const BASE = "/api/v1";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data as T;
}

// ── Project types (frontend-facing) ──

export interface ProjectStateDTO {
  id: string;
  name: string;
  type: string;
  capacityMW?: number;
  location?: string;
  targetPOI?: string;
  targetCOD?: string;
  voltageLevel?: string;
  status: string;
  workflowStage: string;
  files: FileAssetDTO[];
  facts: ProjectFactDTO[];
  openQuestions: OpenQuestionDTO[];
  assumptions: string[];
  conversationHistory: ConversationTurnDTO[];
  currentPlan?: ActionPlanDTO;
  artifacts: ArtifactDTO[];
  recommendedActions: RecommendedActionDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface FileAssetDTO {
  id: string;
  projectId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  role: string;
  status: string;
  summary?: string;
  extractedEntities: string[];
  uploadedAt: string;
  processedAt?: string;
}

export interface ProjectFactDTO {
  id: string;
  key: string;
  value: unknown;
  category: string;
  provenance: { sourceFileName?: string; extractionMethod: string; extractedAt: string };
  confidence: { level: string; score?: number; reason?: string };
  isNormalized: boolean;
}

export interface OpenQuestionDTO {
  id: string;
  projectId: string;
  question: string;
  context?: string;
  targetField?: string;
  priority: string;
  isResolved: boolean;
  answer?: string;
  createdAt: string;
}

export interface ConversationTurnDTO {
  id: string;
  projectId: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}

export interface RecommendedActionDTO {
  id: string;
  title: string;
  description: string;
  priority: number;
  category: string;
  requiredInputs: string[];
  isComplete: boolean;
}

export interface ActionPlanDTO {
  id: string;
  projectId: string;
  actions: RecommendedActionDTO[];
  summary: string;
  createdAt: string;
}

export interface ArtifactDTO {
  id: string;
  projectId: string;
  type: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface AuditEventDTO {
  id: string;
  projectId?: string;
  action: string;
  actor: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

export interface OrchestratorResponseDTO {
  assistantMessage: string;
  actions: string[];
  workflowStage: string;
  openQuestions: OpenQuestionDTO[];
  plan?: ActionPlanDTO;
  extractedFactsCount: number;
  projectState: ProjectStateDTO;
}

// ── API calls ──

export async function createProject(input: {
  name: string;
  type: string;
  capacityMW?: number;
  location?: string;
  targetPOI?: string;
  targetCOD?: string;
  voltageLevel?: string;
}): Promise<ProjectStateDTO> {
  const data = await request<{ project: ProjectStateDTO }>("/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.project;
}

export async function listProjects(): Promise<ProjectStateDTO[]> {
  const data = await request<{ projects: ProjectStateDTO[] }>("/projects");
  return data.projects;
}

export async function getProject(projectId: string): Promise<ProjectStateDTO> {
  const data = await request<{ project: ProjectStateDTO }>(`/projects/${projectId}`);
  return data.project;
}

export async function uploadFiles(projectId: string, files: File[]): Promise<FileAssetDTO[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  const res = await fetch(`${BASE}/projects/${projectId}/files`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data.files;
}

export async function getProjectFiles(projectId: string): Promise<FileAssetDTO[]> {
  const data = await request<{ files: FileAssetDTO[] }>(`/projects/${projectId}/files`);
  return data.files;
}

export async function sendMessage(projectId: string, message: string): Promise<OrchestratorResponseDTO> {
  return request<OrchestratorResponseDTO>(`/projects/${projectId}/conversation`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export async function getConversationHistory(projectId: string): Promise<ConversationTurnDTO[]> {
  const data = await request<{ history: ConversationTurnDTO[] }>(`/projects/${projectId}/conversation`);
  return data.history;
}

export async function getOpenQuestions(projectId: string): Promise<OpenQuestionDTO[]> {
  const data = await request<{ questions: OpenQuestionDTO[] }>(`/projects/${projectId}/questions`);
  return data.questions;
}

export async function answerQuestion(projectId: string, questionId: string, answer: string): Promise<OpenQuestionDTO> {
  const data = await request<{ question: OpenQuestionDTO }>(`/projects/${projectId}/questions`, {
    method: "POST",
    body: JSON.stringify({ questionId, answer }),
  });
  return data.question;
}

export async function generatePlan(projectId: string): Promise<ActionPlanDTO> {
  const data = await request<{ plan: ActionPlanDTO }>(`/projects/${projectId}/plan`, {
    method: "POST",
  });
  return data.plan;
}

export async function getActivityLog(projectId: string, limit = 50): Promise<AuditEventDTO[]> {
  const data = await request<{ events: AuditEventDTO[] }>(`/projects/${projectId}/activity?limit=${limit}`);
  return data.events;
}

export async function triggerExtraction(projectId: string, fileId?: string): Promise<{ count: number }> {
  const data = await request<{ count: number }>(`/projects/${projectId}/extraction`, {
    method: "POST",
    body: JSON.stringify(fileId ? { fileId } : {}),
  });
  return data;
}
