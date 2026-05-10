import { store } from "../db/store";
import { OpenQuestion } from "../models/schemas";
import { QuestionPriority, AuditAction } from "../models/enums";
import { generateCorrelationId } from "../utils/correlation-id";
import { callGeminiStructured } from "../gemini/client";
import {
  buildClarificationPrompt,
  ClarificationOutputSchema,
  PROMPT_VERSION as CLARIFICATION_PROMPT_VERSION,
} from "../gemini/prompts/clarification";
import { createLogger } from "../utils/logger";

const log = createLogger("clarification-service");

function buildProjectSummary(projectId: string): string {
  const project = store.getProjectOrThrow(projectId);
  return `${project.name} | ${project.type} | ${project.capacityMW ?? "?"} MW | ${project.location ?? "?"} | Stage: ${project.workflowStage}`;
}

function buildFactsSummary(projectId: string): string {
  const project = store.getProjectOrThrow(projectId);
  if (project.facts.length === 0) return "No facts extracted yet.";
  return project.facts
    .map((f) => `${f.key}: ${JSON.stringify(f.value)} [${f.confidence.level}]`)
    .join("\n");
}

export async function generateClarificationQuestions(
  projectId: string,
  workflowGoal: string,
  missingFields: string[],
  correlationId?: string,
): Promise<OpenQuestion[]> {
  const projectSummary = buildProjectSummary(projectId);
  const extractedFacts = buildFactsSummary(projectId);
  const existing = store.getAllQuestions(projectId);
  const previousQuestions = existing.map((q) => q.question);

  const prompt = buildClarificationPrompt(
    projectSummary,
    extractedFacts,
    missingFields,
    workflowGoal,
    previousQuestions,
  );

  const result = await callGeminiStructured(
    [prompt],
    ClarificationOutputSchema,
    { correlationId, promptVersion: CLARIFICATION_PROMPT_VERSION },
  );

  const now = new Date().toISOString();
  const questions: OpenQuestion[] = result.data.questions.map((q) => ({
    id: generateCorrelationId(),
    projectId,
    question: q.question,
    context: q.context,
    targetField: q.targetField,
    priority: q.priority,
    isResolved: false,
    createdAt: now,
  }));

  for (const question of questions) {
    store.addQuestion(question);
  }

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.CLARIFICATION_ASKED,
    actor: "system",
    details: {
      questionCount: questions.length,
      canProceed: result.data.canProceedWithoutAnswers,
      risks: result.data.proceedingRisks,
      latencyMs: result.latencyMs,
    },
    correlationId,
    timestamp: now,
  });

  log.info("Clarification questions generated", {
    projectId,
    count: questions.length,
    canProceed: result.data.canProceedWithoutAnswers,
  }, correlationId);

  return questions;
}

export function answerQuestion(
  projectId: string,
  questionId: string,
  answer: string,
): OpenQuestion {
  const resolved = store.resolveQuestion(projectId, questionId, answer);

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.CLARIFICATION_ANSWERED,
    actor: "user",
    details: { questionId, answer: answer.slice(0, 200) },
    timestamp: new Date().toISOString(),
  });

  log.info("Question answered", { projectId, questionId });
  return resolved;
}

export function getOpenQuestions(projectId: string): OpenQuestion[] {
  return store.getOpenQuestions(projectId);
}

export function hasBlockingQuestions(projectId: string): boolean {
  const open = store.getOpenQuestions(projectId);
  return open.some((q) => q.priority === QuestionPriority.BLOCKING);
}
