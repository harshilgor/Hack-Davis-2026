import { GoogleGenerativeAI, GenerativeModel, Part } from "@google/generative-ai";
import { z } from "zod";
import { config } from "../config";
import { createLogger } from "../utils/logger";
import { GeminiError } from "../utils/errors";

const log = createLogger("gemini-client");

let _genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!_genAI) {
    if (!config.gemini.apiKey) {
      throw new GeminiError("GEMINI_API_KEY not configured");
    }
    _genAI = new GoogleGenerativeAI(config.gemini.apiKey);
  }
  return _genAI;
}

function getModel(): GenerativeModel {
  return getGenAI().getGenerativeModel({ model: config.gemini.model });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface GeminiCallOptions {
  correlationId?: string;
  promptVersion?: string;
  maxRetries?: number;
  timeoutMs?: number;
}

export interface GeminiResponse<T> {
  data: T;
  rawText: string;
  promptVersion?: string;
  latencyMs: number;
}

/**
 * Call Gemini with parts and parse the response as JSON, validating against a Zod schema.
 * Retries on transient failures. Logs all calls for auditability.
 */
export async function callGeminiStructured<T>(
  parts: (string | Part)[],
  schema: z.ZodType<T>,
  options: GeminiCallOptions = {},
): Promise<GeminiResponse<T>> {
  const maxRetries = options.maxRetries ?? config.gemini.maxRetries;
  const correlationId = options.correlationId;
  const model = getModel();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const backoffMs = Math.min(1000 * 2 ** attempt, 10_000);
      log.info(`Retry attempt ${attempt}/${maxRetries}, backoff ${backoffMs}ms`, undefined, correlationId);
      await sleep(backoffMs);
    }

    const start = Date.now();
    try {
      const geminiParts: Part[] = parts.map((p) =>
        typeof p === "string" ? { text: p } : p,
      );

      const result = await model.generateContent(geminiParts);
      const rawText = result.response.text();
      const latencyMs = Date.now() - start;

      log.info("Gemini call completed", { latencyMs, attempt, promptVersion: options.promptVersion }, correlationId);

      const cleaned = rawText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      let parsed: unknown;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        log.error("Gemini returned non-JSON response", { rawText: rawText.slice(0, 500) }, correlationId);
        throw new GeminiError("Gemini returned non-JSON response");
      }

      const validated = schema.safeParse(parsed);
      if (!validated.success) {
        log.error("Gemini response failed schema validation", {
          errors: validated.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
          rawKeys: typeof parsed === "object" && parsed ? Object.keys(parsed) : [],
        }, correlationId);
        throw new GeminiError("Gemini response failed validation", {
          issues: validated.error.issues,
        });
      }

      return {
        data: validated.data,
        rawText,
        promptVersion: options.promptVersion,
        latencyMs,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const isRetryable = !(err instanceof GeminiError && err.message.includes("validation"));
      if (!isRetryable || attempt === maxRetries) {
        break;
      }
      log.warn(`Gemini call failed (attempt ${attempt}), will retry`, {
        error: lastError.message,
      }, correlationId);
    }
  }

  throw lastError ?? new GeminiError("Gemini call failed after all retries");
}

/**
 * Call Gemini for free-form text (non-structured). Used for summaries and explanations.
 */
export async function callGeminiText(
  parts: (string | Part)[],
  options: GeminiCallOptions = {},
): Promise<{ text: string; latencyMs: number }> {
  const model = getModel();
  const start = Date.now();

  const geminiParts: Part[] = parts.map((p) =>
    typeof p === "string" ? { text: p } : p,
  );

  const result = await model.generateContent(geminiParts);
  const text = result.response.text();
  const latencyMs = Date.now() - start;

  log.info("Gemini text call completed", { latencyMs, promptVersion: options.promptVersion }, options.correlationId);

  return { text, latencyMs };
}

/**
 * Prepare a file as a Gemini inline data Part.
 */
export function fileToGeminiPart(buffer: Buffer, mimeType: string, fileName: string): Part {
  const name = fileName.toLowerCase();
  const isText = mimeType.startsWith("text/") ||
    name.endsWith(".raw") || name.endsWith(".dymac") ||
    name.endsWith(".sav") || name.endsWith(".csv") ||
    name.endsWith(".dyr") || name.endsWith(".txt");

  if (isText) {
    return { text: `\n--- File: ${fileName} (${mimeType}) ---\n${buffer.toString("utf-8")}\n--- End of ${fileName} ---` };
  }

  return {
    inlineData: {
      mimeType,
      data: buffer.toString("base64"),
    },
  };
}
