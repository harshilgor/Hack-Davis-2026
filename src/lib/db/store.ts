import {
  ProjectState, FileAsset, ConversationTurn, ProjectFact,
  OpenQuestion, ActionPlan, Artifact, JobRecord, AuditEvent,
} from "../models/schemas";
import { WorkflowStage, ProjectType } from "../models/enums";
import { NotFoundError } from "../utils/errors";

/**
 * In-memory typed store with Map-based collections.
 * Provides the same interface a database-backed repository would.
 * Singleton — persists for the lifetime of the server process.
 */
class Store {
  private projects = new Map<string, ProjectState>();
  private fileAssets = new Map<string, FileAsset>();
  private conversationTurns = new Map<string, ConversationTurn[]>();
  private facts = new Map<string, ProjectFact[]>();
  private questions = new Map<string, OpenQuestion[]>();
  private plans = new Map<string, ActionPlan[]>();
  private artifacts = new Map<string, Artifact[]>();
  private jobs = new Map<string, JobRecord>();
  private auditEvents: AuditEvent[] = [];

  // ── Projects ──

  createProject(project: ProjectState): ProjectState {
    this.projects.set(project.id, project);
    this.conversationTurns.set(project.id, []);
    this.facts.set(project.id, []);
    this.questions.set(project.id, []);
    this.plans.set(project.id, []);
    this.artifacts.set(project.id, []);
    return project;
  }

  getProject(id: string): ProjectState | undefined {
    return this.projects.get(id);
  }

  getProjectOrThrow(id: string): ProjectState {
    const p = this.projects.get(id);
    if (!p) throw new NotFoundError("Project", id);
    return p;
  }

  updateProject(id: string, updates: Partial<ProjectState>): ProjectState {
    const existing = this.getProjectOrThrow(id);
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.projects.set(id, updated);
    return updated;
  }

  listProjects(): ProjectState[] {
    return Array.from(this.projects.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  // ── Files ──

  addFile(file: FileAsset): FileAsset {
    this.fileAssets.set(file.id, file);
    const project = this.getProjectOrThrow(file.projectId);
    project.files.push(file);
    project.updatedAt = new Date().toISOString();
    return file;
  }

  getFile(id: string): FileAsset | undefined {
    return this.fileAssets.get(id);
  }

  updateFile(id: string, updates: Partial<FileAsset>): FileAsset {
    const existing = this.fileAssets.get(id);
    if (!existing) throw new NotFoundError("FileAsset", id);
    const updated = { ...existing, ...updates };
    this.fileAssets.set(id, updated);

    const project = this.getProjectOrThrow(existing.projectId);
    const idx = project.files.findIndex((f) => f.id === id);
    if (idx >= 0) project.files[idx] = updated;
    return updated;
  }

  getProjectFiles(projectId: string): FileAsset[] {
    return Array.from(this.fileAssets.values()).filter((f) => f.projectId === projectId);
  }

  // ── Conversation ──

  addConversationTurn(turn: ConversationTurn): ConversationTurn {
    const turns = this.conversationTurns.get(turn.projectId) ?? [];
    turns.push(turn);
    this.conversationTurns.set(turn.projectId, turns);

    const project = this.getProjectOrThrow(turn.projectId);
    project.conversationHistory.push(turn);
    return turn;
  }

  getConversationHistory(projectId: string): ConversationTurn[] {
    return this.conversationTurns.get(projectId) ?? [];
  }

  // ── Facts ──

  addFact(fact: ProjectFact): ProjectFact {
    const projectId = fact.category;
    const list = this.facts.get(projectId) ?? [];
    list.push(fact);
    this.facts.set(projectId, list);
    return fact;
  }

  addFactsToProject(projectId: string, newFacts: ProjectFact[]): void {
    const project = this.getProjectOrThrow(projectId);
    project.facts.push(...newFacts);
    project.updatedAt = new Date().toISOString();
  }

  getProjectFacts(projectId: string): ProjectFact[] {
    return this.getProjectOrThrow(projectId).facts;
  }

  // ── Questions ──

  addQuestion(question: OpenQuestion): OpenQuestion {
    const list = this.questions.get(question.projectId) ?? [];
    list.push(question);
    this.questions.set(question.projectId, list);

    const project = this.getProjectOrThrow(question.projectId);
    project.openQuestions.push(question);
    return question;
  }

  resolveQuestion(projectId: string, questionId: string, answer: string): OpenQuestion {
    const list = this.questions.get(projectId) ?? [];
    const q = list.find((q) => q.id === questionId);
    if (!q) throw new NotFoundError("OpenQuestion", questionId);
    q.isResolved = true;
    q.answer = answer;
    q.answeredAt = new Date().toISOString();

    const project = this.getProjectOrThrow(projectId);
    const pq = project.openQuestions.find((q) => q.id === questionId);
    if (pq) {
      pq.isResolved = true;
      pq.answer = answer;
      pq.answeredAt = q.answeredAt;
    }
    return q;
  }

  getOpenQuestions(projectId: string): OpenQuestion[] {
    return (this.questions.get(projectId) ?? []).filter((q) => !q.isResolved);
  }

  getAllQuestions(projectId: string): OpenQuestion[] {
    return this.questions.get(projectId) ?? [];
  }

  // ── Plans ──

  addPlan(plan: ActionPlan): ActionPlan {
    const list = this.plans.get(plan.projectId) ?? [];
    list.push(plan);
    this.plans.set(plan.projectId, list);

    const project = this.getProjectOrThrow(plan.projectId);
    project.currentPlan = plan;
    project.recommendedActions = plan.actions;
    return plan;
  }

  getLatestPlan(projectId: string): ActionPlan | undefined {
    const list = this.plans.get(projectId) ?? [];
    return list[list.length - 1];
  }

  // ── Artifacts ──

  addArtifact(artifact: Artifact): Artifact {
    const list = this.artifacts.get(artifact.projectId) ?? [];
    list.push(artifact);
    this.artifacts.set(artifact.projectId, list);

    const project = this.getProjectOrThrow(artifact.projectId);
    project.artifacts.push(artifact);
    return artifact;
  }

  getProjectArtifacts(projectId: string): Artifact[] {
    return this.artifacts.get(projectId) ?? [];
  }

  // ── Jobs ──

  addJob(job: JobRecord): JobRecord {
    this.jobs.set(job.id, job);
    return job;
  }

  updateJob(id: string, updates: Partial<JobRecord>): JobRecord {
    const existing = this.jobs.get(id);
    if (!existing) throw new NotFoundError("Job", id);
    const updated = { ...existing, ...updates };
    this.jobs.set(id, updated);
    return updated;
  }

  getJob(id: string): JobRecord | undefined {
    return this.jobs.get(id);
  }

  getProjectJobs(projectId: string): JobRecord[] {
    return Array.from(this.jobs.values()).filter((j) => j.projectId === projectId);
  }

  // ── Audit ──

  addAuditEvent(event: AuditEvent): void {
    this.auditEvents.push(event);
  }

  getAuditEvents(projectId?: string, limit = 50): AuditEvent[] {
    const filtered = projectId
      ? this.auditEvents.filter((e) => e.projectId === projectId)
      : this.auditEvents;
    return filtered.slice(-limit);
  }
}

// Singleton instance
export const store = new Store();
