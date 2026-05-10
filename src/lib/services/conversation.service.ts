import { store } from "../db/store";
import { ConversationTurn, IntentClassification } from "../models/schemas";
import { AgentAction, AuditAction, IntentType } from "../models/enums";
import { generateConversationId, generateCorrelationId } from "../utils/correlation-id";
import { callGeminiStructured } from "../gemini/client";
import {
  buildIntentClassificationPrompt,
  IntentClassificationOutputSchema,
  PROMPT_VERSION as INTENT_PROMPT_VERSION,
} from "../gemini/prompts/intent-classification";
import { createLogger } from "../utils/logger";

const log = createLogger("conversation-service");

export interface ConversationTurnInput {
  projectId: string;
  role: "user" | "assistant" | "system";
  content: string;
}

export function addConversationTurn(input: ConversationTurnInput): ConversationTurn {
  const now = new Date().toISOString();
  const turn: ConversationTurn = {
    id: generateConversationId(),
    projectId: input.projectId,
    role: input.role,
    content: input.content,
    createdAt: now,
  };

  store.addConversationTurn(turn);

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId: input.projectId,
    action: AuditAction.CONVERSATION_TURN,
    actor: input.role,
    details: { turnId: turn.id, role: input.role, contentLength: input.content.length },
    timestamp: now,
  });

  return turn;
}

export function getHistory(projectId: string): ConversationTurn[] {
  return store.getConversationHistory(projectId);
}

export async function classifyIntent(
  projectId: string,
  userMessage: string,
  correlationId?: string,
): Promise<IntentClassification> {
  const project = store.getProjectOrThrow(projectId);
  const files = store.getProjectFiles(projectId);

  const prompt = buildIntentClassificationPrompt(
    userMessage,
    files.length > 0,
    files.map((f) => f.fileName),
    `${project.name} - ${project.type} - ${project.capacityMW ?? "unknown"} MW`,
  );

  const result = await callGeminiStructured(
    [prompt],
    IntentClassificationOutputSchema,
    { correlationId, promptVersion: INTENT_PROMPT_VERSION },
  );

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.INTENT_CLASSIFIED,
    actor: "system",
    details: {
      primaryIntent: result.data.primaryIntent,
      intents: result.data.intents,
      latencyMs: result.latencyMs,
    },
    correlationId,
    timestamp: new Date().toISOString(),
  });

  log.info("Intent classified", {
    projectId,
    primaryIntent: result.data.primaryIntent,
    intentCount: result.data.intents.length,
  }, correlationId);

  return result.data;
}
