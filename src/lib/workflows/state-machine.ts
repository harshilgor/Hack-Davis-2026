import { WorkflowStage, AgentAction } from "../models/enums";
import { WorkflowError } from "../utils/errors";
import { createLogger } from "../utils/logger";

const log = createLogger("state-machine");

/**
 * Defines valid transitions from each workflow stage.
 * The agent may only move along these edges.
 */
const VALID_TRANSITIONS: Record<WorkflowStage, WorkflowStage[]> = {
  [WorkflowStage.INTAKE]: [
    WorkflowStage.FILE_REGISTRATION,
    WorkflowStage.INTENT_CLASSIFICATION,
  ],
  [WorkflowStage.FILE_REGISTRATION]: [
    WorkflowStage.FILE_CLASSIFICATION,
  ],
  [WorkflowStage.FILE_CLASSIFICATION]: [
    WorkflowStage.EXTRACTION,
    WorkflowStage.INTENT_CLASSIFICATION,
  ],
  [WorkflowStage.EXTRACTION]: [
    WorkflowStage.STATE_SYNTHESIS,
  ],
  [WorkflowStage.INTENT_CLASSIFICATION]: [
    WorkflowStage.STATE_SYNTHESIS,
    WorkflowStage.FILE_REGISTRATION,
    WorkflowStage.EXTRACTION,
  ],
  [WorkflowStage.STATE_SYNTHESIS]: [
    WorkflowStage.MISSING_INFO_DETECTION,
    WorkflowStage.PLANNING,
  ],
  [WorkflowStage.MISSING_INFO_DETECTION]: [
    WorkflowStage.CLARIFICATION,
    WorkflowStage.PLANNING,
  ],
  [WorkflowStage.CLARIFICATION]: [
    WorkflowStage.STATE_SYNTHESIS,
    WorkflowStage.PLANNING,
  ],
  [WorkflowStage.PLANNING]: [
    WorkflowStage.DOWNSTREAM_HANDOFF,
    WorkflowStage.ARTIFACT_GENERATION,
    WorkflowStage.REVIEW,
    WorkflowStage.CLARIFICATION,
  ],
  [WorkflowStage.DOWNSTREAM_HANDOFF]: [
    WorkflowStage.ARTIFACT_GENERATION,
    WorkflowStage.REVIEW,
  ],
  [WorkflowStage.ARTIFACT_GENERATION]: [
    WorkflowStage.REVIEW,
    WorkflowStage.COMPLETE,
  ],
  [WorkflowStage.REVIEW]: [
    WorkflowStage.PLANNING,
    WorkflowStage.CLARIFICATION,
    WorkflowStage.COMPLETE,
    WorkflowStage.ARTIFACT_GENERATION,
  ],
  [WorkflowStage.COMPLETE]: [],
};

/**
 * Which agent actions are valid in each stage.
 */
const STAGE_ACTIONS: Record<WorkflowStage, AgentAction[]> = {
  [WorkflowStage.INTAKE]: [AgentAction.ASK_CLARIFICATION, AgentAction.CLASSIFY_FILES],
  [WorkflowStage.FILE_REGISTRATION]: [AgentAction.CLASSIFY_FILES],
  [WorkflowStage.FILE_CLASSIFICATION]: [AgentAction.CLASSIFY_FILES, AgentAction.PARSE_FILE],
  [WorkflowStage.EXTRACTION]: [AgentAction.PARSE_FILE, AgentAction.EXTRACT_ENTITIES],
  [WorkflowStage.INTENT_CLASSIFICATION]: [AgentAction.SUMMARIZE_STATE],
  [WorkflowStage.STATE_SYNTHESIS]: [AgentAction.SUMMARIZE_STATE, AgentAction.DETECT_MISSING_INFO],
  [WorkflowStage.MISSING_INFO_DETECTION]: [AgentAction.DETECT_MISSING_INFO, AgentAction.ASK_CLARIFICATION],
  [WorkflowStage.CLARIFICATION]: [AgentAction.ASK_CLARIFICATION, AgentAction.WAIT_FOR_CONFIRMATION],
  [WorkflowStage.PLANNING]: [AgentAction.CREATE_PLAN, AgentAction.PREPARE_PSSE_OUTPUT],
  [WorkflowStage.DOWNSTREAM_HANDOFF]: [AgentAction.PREPARE_PSSE_OUTPUT],
  [WorkflowStage.ARTIFACT_GENERATION]: [AgentAction.PREPARE_PSSE_OUTPUT, AgentAction.SUMMARIZE_STATE],
  [WorkflowStage.REVIEW]: [AgentAction.WAIT_FOR_CONFIRMATION, AgentAction.SUMMARIZE_STATE],
  [WorkflowStage.COMPLETE]: [],
};

export function canTransition(from: WorkflowStage, to: WorkflowStage): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertTransition(from: WorkflowStage, to: WorkflowStage): void {
  if (!canTransition(from, to)) {
    throw new WorkflowError(
      `Invalid workflow transition: ${from} → ${to}`,
      { from, to, validTargets: VALID_TRANSITIONS[from] },
    );
  }
}

export function getValidNextStages(current: WorkflowStage): WorkflowStage[] {
  return VALID_TRANSITIONS[current] ?? [];
}

export function getValidActions(stage: WorkflowStage): AgentAction[] {
  return STAGE_ACTIONS[stage] ?? [];
}

export function isActionValidInStage(action: AgentAction, stage: WorkflowStage): boolean {
  return STAGE_ACTIONS[stage]?.includes(action) ?? false;
}

/**
 * Given the current project state, determine the best next agent action.
 */
export function determineNextAction(
  stage: WorkflowStage,
  hasFiles: boolean,
  hasExtractedFacts: boolean,
  hasOpenQuestions: boolean,
  unresolvedQuestionCount: number,
): AgentAction {
  switch (stage) {
    case WorkflowStage.INTAKE:
      return hasFiles ? AgentAction.CLASSIFY_FILES : AgentAction.ASK_CLARIFICATION;

    case WorkflowStage.FILE_REGISTRATION:
    case WorkflowStage.FILE_CLASSIFICATION:
      return AgentAction.CLASSIFY_FILES;

    case WorkflowStage.EXTRACTION:
      return AgentAction.EXTRACT_ENTITIES;

    case WorkflowStage.INTENT_CLASSIFICATION:
    case WorkflowStage.STATE_SYNTHESIS:
      return AgentAction.SUMMARIZE_STATE;

    case WorkflowStage.MISSING_INFO_DETECTION:
      return unresolvedQuestionCount > 0
        ? AgentAction.ASK_CLARIFICATION
        : AgentAction.DETECT_MISSING_INFO;

    case WorkflowStage.CLARIFICATION:
      return AgentAction.ASK_CLARIFICATION;

    case WorkflowStage.PLANNING:
      return AgentAction.CREATE_PLAN;

    case WorkflowStage.DOWNSTREAM_HANDOFF:
    case WorkflowStage.ARTIFACT_GENERATION:
      return AgentAction.PREPARE_PSSE_OUTPUT;

    case WorkflowStage.REVIEW:
      return AgentAction.WAIT_FOR_CONFIRMATION;

    default:
      return AgentAction.SUMMARIZE_STATE;
  }
}

/**
 * Determine the next workflow stage based on current state signals.
 */
export function determineNextStage(
  current: WorkflowStage,
  signals: {
    hasFiles: boolean;
    allFilesClassified: boolean;
    allFilesExtracted: boolean;
    hasFacts: boolean;
    hasBlockingQuestions: boolean;
    hasPlan: boolean;
  },
): WorkflowStage {
  const valid = getValidNextStages(current);
  if (valid.length === 0) return current;

  switch (current) {
    case WorkflowStage.INTAKE:
      return signals.hasFiles
        ? WorkflowStage.FILE_REGISTRATION
        : WorkflowStage.INTENT_CLASSIFICATION;

    case WorkflowStage.FILE_REGISTRATION:
      return WorkflowStage.FILE_CLASSIFICATION;

    case WorkflowStage.FILE_CLASSIFICATION:
      return signals.allFilesClassified
        ? WorkflowStage.EXTRACTION
        : WorkflowStage.INTENT_CLASSIFICATION;

    case WorkflowStage.EXTRACTION:
      return WorkflowStage.STATE_SYNTHESIS;

    case WorkflowStage.INTENT_CLASSIFICATION:
      if (signals.hasFiles && !signals.allFilesExtracted) return WorkflowStage.EXTRACTION;
      return WorkflowStage.STATE_SYNTHESIS;

    case WorkflowStage.STATE_SYNTHESIS:
      return signals.hasBlockingQuestions
        ? WorkflowStage.MISSING_INFO_DETECTION
        : WorkflowStage.PLANNING;

    case WorkflowStage.MISSING_INFO_DETECTION:
      return signals.hasBlockingQuestions
        ? WorkflowStage.CLARIFICATION
        : WorkflowStage.PLANNING;

    case WorkflowStage.CLARIFICATION:
      return signals.hasBlockingQuestions
        ? WorkflowStage.CLARIFICATION
        : WorkflowStage.STATE_SYNTHESIS;

    case WorkflowStage.PLANNING:
      return WorkflowStage.ARTIFACT_GENERATION;

    case WorkflowStage.DOWNSTREAM_HANDOFF:
      return WorkflowStage.ARTIFACT_GENERATION;

    case WorkflowStage.ARTIFACT_GENERATION:
      return WorkflowStage.REVIEW;

    case WorkflowStage.REVIEW:
      return WorkflowStage.COMPLETE;

    default:
      return current;
  }
}
