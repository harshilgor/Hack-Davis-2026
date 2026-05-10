import { store } from "../db/store";
import { ConversationTurn, ProjectState, OpenQuestion, ActionPlan, ProjectFact } from "../models/schemas";
import { WorkflowStage, AgentAction, FileStatus, AuditAction, IntentType } from "../models/enums";
import { generateCorrelationId, generateConversationId } from "../utils/correlation-id";
import {
  assertTransition,
  determineNextStage,
  determineNextAction,
} from "../workflows/state-machine";
import * as conversationService from "./conversation.service";
import * as fileIngestionService from "./file-ingestion.service";
import * as extractionService from "./extraction.service";
import * as clarificationService from "./clarification.service";
import * as planningService from "./planning.service";
import * as projectService from "./project.service";
import { callGeminiStructured } from "../gemini/client";
import {
  buildStateSynthesisPrompt,
  StateSynthesisOutputSchema,
  PROMPT_VERSION as SYNTHESIS_PROMPT_VERSION,
} from "../gemini/prompts/state-synthesis";
import { createLogger } from "../utils/logger";

const log = createLogger("orchestration-service");

export interface OrchestratorResponse {
  projectId: string;
  assistantMessage: string;
  actions: AgentAction[];
  workflowStage: WorkflowStage;
  openQuestions: OpenQuestion[];
  plan?: ActionPlan;
  extractedFacts: ProjectFact[];
  projectState: ProjectState;
}

/**
 * Main orchestration entry point. Receives a user message and drives the agentic workflow.
 */
export async function processUserMessage(
  projectId: string,
  userMessage: string,
): Promise<OrchestratorResponse> {
  const correlationId = generateCorrelationId();
  log.info("Processing user message", { projectId, messageLength: userMessage.length }, correlationId);

  conversationService.addConversationTurn({
    projectId,
    role: "user",
    content: userMessage,
  });

  const project = store.getProjectOrThrow(projectId);
  const actionsPerformed: AgentAction[] = [];
  let assistantMessage = "";
  let extractedFacts: ProjectFact[] = [];

  // Step 1: Classify intent
  const intentResult = await conversationService.classifyIntent(
    projectId, userMessage, correlationId,
  );
  const primaryIntent = intentResult.primaryIntent;

  // Step 2: Advance workflow based on current state and intent
  const files = store.getProjectFiles(projectId);
  const hasFiles = files.length > 0;
  const allClassified = files.every(
    (f) => f.status !== FileStatus.REGISTERED,
  );
  const allExtracted = files.length > 0 && files.every(
    (f) => f.status === FileStatus.EXTRACTED || f.status === FileStatus.FAILED,
  );
  const hasFacts = project.facts.length > 0;
  const hasBlockingQs = clarificationService.hasBlockingQuestions(projectId);

  // Step 3: Classify unclassified files if present
  if (hasFiles && !allClassified) {
    try {
      await fileIngestionService.classifyFiles(projectId, correlationId);
      actionsPerformed.push(AgentAction.CLASSIFY_FILES);
    } catch (err) {
      log.error("File classification failed", { error: String(err) }, correlationId);
    }
  }

  // Step 4: Extract from files if classified but not extracted
  const updatedFiles = store.getProjectFiles(projectId);
  const needsExtraction = updatedFiles.some(
    (f) => f.status === FileStatus.CLASSIFIED,
  );

  if (needsExtraction) {
    try {
      extractedFacts = await extractionService.extractAllFiles(projectId, correlationId);
      actionsPerformed.push(AgentAction.EXTRACT_ENTITIES);
    } catch (err) {
      log.error("Extraction failed", { error: String(err) }, correlationId);
    }
  }

  // Step 5: Synthesize state
  let synthesis;
  try {
    const currentProject = store.getProjectOrThrow(projectId);
    const factsSummary = currentProject.facts.length > 0
      ? currentProject.facts.map((f) => `${f.key}: ${JSON.stringify(f.value)}`).join("\n")
      : "No facts yet.";
    const filesSummary = updatedFiles.map((f) => `${f.fileName} (${f.role})`).join("\n") || "No files.";
    const conversationContext = store.getConversationHistory(projectId)
      .slice(-5)
      .map((t) => `${t.role}: ${t.content.slice(0, 200)}`)
      .join("\n");

    synthesis = await callGeminiStructured(
      [buildStateSynthesisPrompt(currentProject.name, factsSummary, filesSummary, conversationContext)],
      StateSynthesisOutputSchema,
      { correlationId, promptVersion: SYNTHESIS_PROMPT_VERSION },
    );
    actionsPerformed.push(AgentAction.SUMMARIZE_STATE);
  } catch (err) {
    log.error("State synthesis failed", { error: String(err) }, correlationId);
  }

  // Step 6: Determine if clarification is needed
  let openQuestions: OpenQuestion[] = [];
  const missingFields = synthesis?.data.missingCriticalInfo ?? [];

  if (missingFields.length > 0 && !hasBlockingQs) {
    try {
      const workflowGoal = getWorkflowGoalDescription(primaryIntent);
      openQuestions = await clarificationService.generateClarificationQuestions(
        projectId, workflowGoal, missingFields, correlationId,
      );
      actionsPerformed.push(AgentAction.ASK_CLARIFICATION);
    } catch (err) {
      log.error("Clarification generation failed", { error: String(err) }, correlationId);
    }
  } else {
    openQuestions = clarificationService.getOpenQuestions(projectId);
  }

  // Step 7: Generate plan if we have enough data and the intent calls for it
  let plan: ActionPlan | undefined;
  const planIntents = [
    IntentType.BUILD_WORKSTATION,
    IntentType.GENERATE_PSSE_PLAN,
    IntentType.PREPARE_PSSE_INPUTS,
    IntentType.BUILD_DASHBOARD,
    IntentType.EXTRACT_PROJECT_DATA,
  ];

  if (
    planIntents.includes(primaryIntent) &&
    (hasFacts || extractedFacts.length > 0) &&
    openQuestions.filter((q) => q.priority === "blocking").length === 0
  ) {
    try {
      plan = await planningService.generatePlan(projectId, correlationId);
      actionsPerformed.push(AgentAction.CREATE_PLAN);
    } catch (err) {
      log.error("Plan generation failed", { error: String(err) }, correlationId);
    }
  }

  // Step 8: Determine workflow progression
  const signals = {
    hasFiles: updatedFiles.length > 0,
    allFilesClassified: updatedFiles.every((f) => f.status !== FileStatus.REGISTERED),
    allFilesExtracted: updatedFiles.every(
      (f) => f.status === FileStatus.EXTRACTED || f.status === FileStatus.FAILED,
    ),
    hasFacts: hasFacts || extractedFacts.length > 0,
    hasBlockingQuestions: openQuestions.some((q) => q.priority === "blocking"),
    hasPlan: !!plan,
  };

  const nextStage = determineNextStage(project.workflowStage, signals);
  if (nextStage !== project.workflowStage) {
    try {
      assertTransition(project.workflowStage, nextStage);
      projectService.updateProjectStage(projectId, nextStage);
    } catch (err) {
      log.warn("Workflow transition blocked", {
        from: project.workflowStage,
        to: nextStage,
        error: String(err),
      }, correlationId);
    }
  }

  // Step 9: Build assistant response
  assistantMessage = buildAssistantResponse(
    primaryIntent,
    synthesis?.data,
    openQuestions,
    plan,
    extractedFacts,
    actionsPerformed,
  );

  conversationService.addConversationTurn({
    projectId,
    role: "assistant",
    content: assistantMessage,
  });

  const finalState = projectService.getProjectState(projectId);

  log.info("Orchestration complete", {
    projectId,
    actions: actionsPerformed,
    stage: finalState.workflowStage,
    questionsGenerated: openQuestions.length,
    factsExtracted: extractedFacts.length,
  }, correlationId);

  return {
    projectId,
    assistantMessage,
    actions: actionsPerformed,
    workflowStage: finalState.workflowStage,
    openQuestions,
    plan,
    extractedFacts,
    projectState: finalState,
  };
}

function getWorkflowGoalDescription(intent: IntentType): string {
  const goals: Record<IntentType, string> = {
    [IntentType.CREATE_PROJECT_WORKSPACE]: "Setting up a project workspace",
    [IntentType.ANALYZE_UPLOADED_FILES]: "Analyzing uploaded project files",
    [IntentType.BUILD_DASHBOARD]: "Building a project dashboard",
    [IntentType.BUILD_WORKSTATION]: "Creating a full project workstation",
    [IntentType.EXTRACT_PROJECT_DATA]: "Extracting structured project data",
    [IntentType.PREPARE_PSSE_INPUTS]: "Preparing PSS/E model inputs",
    [IntentType.GENERATE_PSSE_PLAN]: "Generating a PSS/E analysis plan",
    [IntentType.SUMMARIZE_PROJECT]: "Summarizing the current project state",
    [IntentType.REQUEST_MISSING_INFORMATION]: "Processing newly provided information",
    [IntentType.MODIFY_EXISTING_PROJECT]: "Modifying the existing project",
    [IntentType.EXPORT_ARTIFACTS]: "Exporting project artifacts",
  };
  return goals[intent] ?? "Processing project request";
}

function buildAssistantResponse(
  intent: IntentType,
  synthesis: { projectSummary: string; completenessScore: number; nextStepRecommendation: string } | undefined,
  openQuestions: OpenQuestion[],
  plan: ActionPlan | undefined,
  extractedFacts: ProjectFact[],
  actions: AgentAction[],
): string {
  const parts: string[] = [];

  if (synthesis) {
    parts.push(synthesis.projectSummary);

    if (synthesis.completenessScore < 100) {
      parts.push(`\nProject data completeness: ${synthesis.completenessScore}%`);
    }
  }

  if (extractedFacts.length > 0) {
    parts.push(`\nI extracted ${extractedFacts.length} data points from your files.`);
  }

  if (openQuestions.length > 0) {
    const blocking = openQuestions.filter((q) => q.priority === "blocking");
    if (blocking.length > 0) {
      parts.push(`\nI need a few critical pieces of information before proceeding:`);
      blocking.forEach((q, i) => parts.push(`${i + 1}. ${q.question}`));
    } else {
      parts.push(`\nI have some questions that would improve the analysis:`);
      openQuestions.slice(0, 3).forEach((q, i) => parts.push(`${i + 1}. ${q.question}`));
    }
  }

  if (plan) {
    parts.push(`\nI've created an action plan with ${plan.actions.length} steps:`);
    plan.actions.slice(0, 5).forEach((a, i) =>
      parts.push(`${i + 1}. ${a.title} — ${a.description}`),
    );

    if (plan.actions.length > 5) {
      parts.push(`...and ${plan.actions.length - 5} more steps.`);
    }
  }

  if (synthesis?.nextStepRecommendation) {
    parts.push(`\nRecommended next step: ${synthesis.nextStepRecommendation}`);
  }

  if (parts.length === 0) {
    parts.push("I'm analyzing your request. Let me process the available information and get back to you with a structured response.");
  }

  return parts.join("\n");
}
