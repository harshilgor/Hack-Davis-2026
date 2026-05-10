import { store } from "../db/store";
import { ProjectState, AuditEvent } from "../models/schemas";
import { WorkflowStage, ProjectType, AuditAction } from "../models/enums";
import { generateProjectId, generateCorrelationId } from "../utils/correlation-id";
import { createLogger } from "../utils/logger";

const log = createLogger("project-service");

export interface CreateProjectInput {
  name: string;
  type: ProjectType;
  capacityMW?: number;
  location?: string;
  targetPOI?: string;
  targetCOD?: string;
  voltageLevel?: string;
}

export function createProject(input: CreateProjectInput): ProjectState {
  const now = new Date().toISOString();
  const id = generateProjectId();
  const correlationId = generateCorrelationId();

  const project: ProjectState = {
    id,
    name: input.name,
    type: input.type,
    capacityMW: input.capacityMW,
    location: input.location,
    targetPOI: input.targetPOI,
    targetCOD: input.targetCOD,
    voltageLevel: input.voltageLevel,
    status: "draft",
    workflowStage: WorkflowStage.INTAKE,
    files: [],
    facts: [],
    openQuestions: [],
    assumptions: [],
    conversationHistory: [],
    artifacts: [],
    recommendedActions: [],
    createdAt: now,
    updatedAt: now,
  };

  store.createProject(project);

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId: id,
    action: AuditAction.PROJECT_CREATED,
    actor: "system",
    details: { name: input.name, type: input.type },
    correlationId,
    timestamp: now,
  });

  log.info("Project created", { projectId: id, name: input.name }, correlationId);
  return project;
}

export function getProject(id: string): ProjectState {
  return store.getProjectOrThrow(id);
}

export function listProjects(): ProjectState[] {
  return store.listProjects();
}

export function updateProjectStage(projectId: string, stage: WorkflowStage): ProjectState {
  const project = store.getProjectOrThrow(projectId);
  const updated = store.updateProject(projectId, {
    workflowStage: stage,
    status: stage === WorkflowStage.COMPLETE ? "complete" : "active",
  });

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId,
    action: AuditAction.WORKFLOW_TRANSITION,
    actor: "system",
    details: { from: project.workflowStage, to: stage },
    timestamp: new Date().toISOString(),
  });

  log.info("Workflow stage updated", { projectId, from: project.workflowStage, to: stage });
  return updated;
}

export function getProjectState(projectId: string): ProjectState {
  const project = store.getProjectOrThrow(projectId);
  return {
    ...project,
    files: store.getProjectFiles(projectId),
    openQuestions: store.getAllQuestions(projectId),
    conversationHistory: store.getConversationHistory(projectId),
    artifacts: store.getProjectArtifacts(projectId),
  };
}
