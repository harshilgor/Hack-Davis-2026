import { store } from "../db/store";
import { ActionPlan, RecommendedAction } from "../models/schemas";
import { AuditAction } from "../models/enums";
import { generateCorrelationId } from "../utils/correlation-id";
import { callGeminiStructured } from "../gemini/client";
import {
  buildPlanningPrompt,
  PlanOutputSchema,
  PROMPT_VERSION as PLANNING_PROMPT_VERSION,
} from "../gemini/prompts/planning";
import { createLogger } from "../utils/logger";

const log = createLogger("planning-service");

export async function generatePlan(
  projectId: string,
  correlationId?: string,
): Promise<ActionPlan> {
  const project = store.getProjectOrThrow(projectId);
  const files = store.getProjectFiles(projectId);
  const openQuestions = store.getOpenQuestions(projectId);
  const history = store.getConversationHistory(projectId);

  const projectSummary = `${project.name} | ${project.type} | ${project.capacityMW ?? "?"} MW | ${project.location ?? "?"}`;

  const extractedFacts = project.facts.length > 0
    ? project.facts.map((f) => `${f.key}: ${JSON.stringify(f.value)} [${f.confidence.level}]`).join("\n")
    : "No facts extracted yet.";

  const userIntents = history
    .filter((t) => t.role === "user")
    .map((t) => t.content)
    .slice(-3)
    .join("\n");

  const openQuestionsStr = openQuestions.length > 0
    ? openQuestions.map((q) => `- [${q.priority}] ${q.question}`).join("\n")
    : "No open questions.";

  const filesStr = files.length > 0
    ? files.map((f) => `- ${f.fileName} (${f.role}, ${f.status})`).join("\n")
    : "No files uploaded.";

  const prompt = buildPlanningPrompt(
    projectSummary,
    extractedFacts,
    userIntents,
    openQuestionsStr,
    filesStr,
  );

  const result = await callGeminiStructured(
    [prompt],
    PlanOutputSchema,
    { correlationId, promptVersion: PLANNING_PROMPT_VERSION },
  );

  const now = new Date().toISOString();
  const actions: RecommendedAction[] = result.data.actions.map((a, i) => ({
    id: generateCorrelationId(),
    title: a.title,
    description: a.description,
    priority: a.priority,
    category: a.category,
    requiredInputs: a.requiredInputs,
    isComplete: false,
  }));

  const plan: ActionPlan = {
    id: generateCorrelationId(),
    projectId,
    actions,
    summary: result.data.summary,
    createdAt: now,
    promptVersion: PLANNING_PROMPT_VERSION,
  };

  store.addPlan(plan);

  store.updateProject(projectId, {
    assumptions: [...project.assumptions, ...result.data.assumptions],
  });

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.PLAN_GENERATED,
    actor: "system",
    details: {
      planId: plan.id,
      actionCount: actions.length,
      risks: result.data.risks,
      latencyMs: result.latencyMs,
    },
    correlationId,
    timestamp: now,
  });

  log.info("Plan generated", { projectId, actionCount: actions.length }, correlationId);
  return plan;
}

export function getLatestPlan(projectId: string): ActionPlan | undefined {
  return store.getLatestPlan(projectId);
}
