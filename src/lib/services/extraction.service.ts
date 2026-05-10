import { store } from "../db/store";
import { ProjectFact, FileAsset } from "../models/schemas";
import { FileStatus, ConfidenceLevel, AuditAction } from "../models/enums";
import { generateCorrelationId } from "../utils/correlation-id";
import { callGeminiStructured } from "../gemini/client";
import { fileToGeminiPart } from "../gemini/client";
import {
  buildEntityExtractionPrompt,
  ExtractionOutputSchema,
  PROMPT_VERSION as EXTRACTION_PROMPT_VERSION,
} from "../gemini/prompts/entity-extraction";
import { getFileBuffer } from "./file-ingestion.service";
import { createLogger } from "../utils/logger";

const log = createLogger("extraction-service");

function buildExistingFactsSummary(projectId: string): string {
  const facts = store.getProjectOrThrow(projectId).facts;
  if (facts.length === 0) return "No facts extracted yet.";
  return facts.map((f) => `${f.key}: ${JSON.stringify(f.value)} (${f.confidence.level})`).join("\n");
}

export async function extractFromFile(
  projectId: string,
  fileId: string,
  correlationId?: string,
): Promise<ProjectFact[]> {
  const file = store.getFile(fileId);
  if (!file) throw new Error(`File ${fileId} not found`);

  store.updateFile(fileId, { status: FileStatus.EXTRACTING });

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.EXTRACTION_STARTED,
    actor: "system",
    details: { fileId, fileName: file.fileName },
    correlationId,
    timestamp: new Date().toISOString(),
  });

  const buffer = getFileBuffer(fileId);
  if (!buffer) {
    store.updateFile(fileId, { status: FileStatus.FAILED });
    throw new Error(`File buffer not found for ${fileId}`);
  }

  const isText = file.mimeType.startsWith("text/") ||
    file.fileName.endsWith(".raw") || file.fileName.endsWith(".dymac") ||
    file.fileName.endsWith(".csv") || file.fileName.endsWith(".dyr") ||
    file.fileName.endsWith(".txt");

  let fileContent: string;
  if (isText) {
    fileContent = buffer.toString("utf-8");
  } else {
    fileContent = `[Binary file: ${file.fileName}, ${file.mimeType}, ${file.sizeBytes} bytes — content sent as inline data to Gemini]`;
  }

  const existingFacts = buildExistingFactsSummary(projectId);

  const prompt = buildEntityExtractionPrompt(
    fileContent,
    file.fileName,
    file.role,
    existingFacts,
  );

  const parts = [prompt];
  if (!isText) {
    const geminiPart = fileToGeminiPart(buffer, file.mimeType, file.fileName);
    parts.push(geminiPart as unknown as string);
  }

  const result = await callGeminiStructured(
    parts,
    ExtractionOutputSchema,
    { correlationId, promptVersion: EXTRACTION_PROMPT_VERSION },
  );

  const now = new Date().toISOString();
  const newFacts: ProjectFact[] = result.data.entities.map((entity) => ({
    id: generateCorrelationId(),
    key: entity.key,
    value: entity.value,
    category: entity.category,
    provenance: {
      sourceFileId: fileId,
      sourceFileName: file.fileName,
      extractionMethod: "gemini" as const,
      extractedAt: now,
      promptVersion: EXTRACTION_PROMPT_VERSION,
    },
    confidence: {
      level: entity.confidence,
      reason: entity.source,
    },
    isNormalized: false,
  }));

  store.addFactsToProject(projectId, newFacts);
  store.updateFile(fileId, {
    status: FileStatus.EXTRACTED,
    summary: result.data.summary,
    extractedEntities: newFacts.map((f) => f.key),
    processedAt: now,
  });

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.EXTRACTION_COMPLETED,
    actor: "system",
    details: {
      fileId,
      fileName: file.fileName,
      factsExtracted: newFacts.length,
      warnings: result.data.warnings,
      missingFields: result.data.missingCriticalFields,
      latencyMs: result.latencyMs,
    },
    correlationId,
    timestamp: now,
  });

  log.info("Extraction completed", {
    projectId,
    fileId,
    factsExtracted: newFacts.length,
  }, correlationId);

  return newFacts;
}

export async function extractAllFiles(
  projectId: string,
  correlationId?: string,
): Promise<ProjectFact[]> {
  const files = store.getProjectFiles(projectId);
  const extractable = files.filter(
    (f) => f.status === FileStatus.CLASSIFIED || f.status === FileStatus.PARSED,
  );

  const allFacts: ProjectFact[] = [];
  for (const file of extractable) {
    try {
      const facts = await extractFromFile(projectId, file.id, correlationId);
      allFacts.push(...facts);
    } catch (err) {
      log.error(`Extraction failed for file ${file.fileName}`, {
        error: err instanceof Error ? err.message : String(err),
        fileId: file.id,
      }, correlationId);
    }
  }

  return allFacts;
}
