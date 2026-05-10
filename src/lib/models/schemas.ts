import { z } from "zod";
import {
  WorkflowStage, ProjectType, FileRole, FileStatus,
  IntentType, QuestionPriority, ConfidenceLevel,
  JobStatus, AgentAction, AuditAction,
} from "./enums";

// ── Provenance & Confidence ──

export const FactProvenanceSchema = z.object({
  sourceFileId: z.string().optional(),
  sourceFileName: z.string().optional(),
  extractionMethod: z.enum(["gemini", "deterministic_parser", "user_input", "inferred"]),
  extractedAt: z.string(),
  promptVersion: z.string().optional(),
});

export const FactConfidenceSchema = z.object({
  level: z.nativeEnum(ConfidenceLevel),
  score: z.number().min(0).max(1).optional(),
  reason: z.string().optional(),
});

// ── Project Fact ──

export const ProjectFactSchema = z.object({
  id: z.string(),
  key: z.string(),
  value: z.unknown(),
  category: z.string(),
  provenance: FactProvenanceSchema,
  confidence: FactConfidenceSchema,
  isNormalized: z.boolean().default(false),
});

// ── File Asset ──

export const FileAssetSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  fileName: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  role: z.nativeEnum(FileRole),
  status: z.nativeEnum(FileStatus),
  summary: z.string().optional(),
  extractedEntities: z.array(z.string()).default([]),
  uploadedAt: z.string(),
  processedAt: z.string().optional(),
});

// ── Open Question ──

export const OpenQuestionSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  question: z.string(),
  context: z.string().optional(),
  targetField: z.string().optional(),
  priority: z.nativeEnum(QuestionPriority),
  isResolved: z.boolean().default(false),
  answer: z.string().optional(),
  answeredAt: z.string().optional(),
  createdAt: z.string(),
});

// ── Intent Classification ──

export const IntentScoreSchema = z.object({
  intent: z.nativeEnum(IntentType),
  confidence: z.number().min(0).max(1),
});

export const IntentClassificationSchema = z.object({
  intents: z.array(IntentScoreSchema),
  primaryIntent: z.nativeEnum(IntentType),
  reasoning: z.string(),
});

// ── Conversation Turn ──

export const ConversationTurnSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  intents: z.array(IntentScoreSchema).optional(),
  agentActions: z.array(z.nativeEnum(AgentAction)).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string(),
});

// ── Action Plan ──

export const RecommendedActionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  priority: z.number().min(1).max(10),
  category: z.string(),
  requiredInputs: z.array(z.string()).default([]),
  isComplete: z.boolean().default(false),
});

export const ActionPlanSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  actions: z.array(RecommendedActionSchema),
  summary: z.string(),
  createdAt: z.string(),
  promptVersion: z.string().optional(),
});

// ── PSSE Handoff ──

export const PSSEHandoffSchema = z.object({
  userObjective: z.string(),
  normalizedFacts: z.array(ProjectFactSchema),
  relevantFileIds: z.array(z.string()),
  authoritativeDataSources: z.array(z.string()),
  assumptions: z.array(z.string()),
  missingFields: z.array(z.string()),
  recommendedWorkflow: z.string(),
  executionMode: z.string(),
  constraints: z.array(z.string()),
  validationNotes: z.array(z.string()),
});

// ── Artifact ──

export const ArtifactSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  type: z.enum(["psse_script", "summary_report", "handoff_package", "action_plan", "dashboard_config"]),
  title: z.string(),
  content: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string(),
});

// ── Job Record ──

export const JobRecordSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  type: z.string(),
  status: z.nativeEnum(JobStatus),
  input: z.record(z.string(), z.unknown()).optional(),
  output: z.record(z.string(), z.unknown()).optional(),
  error: z.string().optional(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
});

// ── Audit Event ──

export const AuditEventSchema = z.object({
  id: z.string(),
  projectId: z.string().optional(),
  action: z.nativeEnum(AuditAction),
  actor: z.string().default("system"),
  details: z.record(z.string(), z.unknown()).optional(),
  correlationId: z.string().optional(),
  timestamp: z.string(),
});

// ── Canonical Project State ──

export const ProjectStateSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.nativeEnum(ProjectType),
  capacityMW: z.number().optional(),
  location: z.string().optional(),
  targetPOI: z.string().optional(),
  targetCOD: z.string().optional(),
  voltageLevel: z.string().optional(),
  status: z.enum(["draft", "active", "analyzing", "planning", "complete"]),
  workflowStage: z.nativeEnum(WorkflowStage),
  files: z.array(FileAssetSchema).default([]),
  facts: z.array(ProjectFactSchema).default([]),
  openQuestions: z.array(OpenQuestionSchema).default([]),
  assumptions: z.array(z.string()).default([]),
  conversationHistory: z.array(ConversationTurnSchema).default([]),
  currentPlan: ActionPlanSchema.optional(),
  artifacts: z.array(ArtifactSchema).default([]),
  recommendedActions: z.array(RecommendedActionSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ── Inferred TypeScript types ──

export type FactProvenance = z.infer<typeof FactProvenanceSchema>;
export type FactConfidence = z.infer<typeof FactConfidenceSchema>;
export type ProjectFact = z.infer<typeof ProjectFactSchema>;
export type FileAsset = z.infer<typeof FileAssetSchema>;
export type OpenQuestion = z.infer<typeof OpenQuestionSchema>;
export type IntentScore = z.infer<typeof IntentScoreSchema>;
export type IntentClassification = z.infer<typeof IntentClassificationSchema>;
export type ConversationTurn = z.infer<typeof ConversationTurnSchema>;
export type RecommendedAction = z.infer<typeof RecommendedActionSchema>;
export type ActionPlan = z.infer<typeof ActionPlanSchema>;
export type PSSEHandoff = z.infer<typeof PSSEHandoffSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
export type JobRecord = z.infer<typeof JobRecordSchema>;
export type AuditEvent = z.infer<typeof AuditEventSchema>;
export type ProjectState = z.infer<typeof ProjectStateSchema>;
