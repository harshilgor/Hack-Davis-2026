"use client";

import { createContext, useContext } from "react";
import type {
  ProjectStateDTO, FileAssetDTO, ConversationTurnDTO,
  OpenQuestionDTO, ActionPlanDTO, ProjectFactDTO, AuditEventDTO,
  RecommendedActionDTO,
} from "@/lib/api-client";

// Legacy Project type for backward compatibility
export interface Project {
  id: string;
  name: string;
  type: string;
  capacityMW: number;
  location: string;
  targetPOI?: string;
  targetCOD?: string;
  voltageLevel?: string;
  status: "Draft" | "Analysis Complete";
  createdAt: string;
}

export interface AppState {
  // Legacy fields
  currentProject: Project | null;
  projects: Project[];
  activeTab: "analysis" | "input" | "output" | "workspace";
  showNewProjectModal: boolean;
  userName: string;

  // Agentic state
  agenticProject: ProjectStateDTO | null;
  conversationHistory: ConversationTurnDTO[];
  openQuestions: OpenQuestionDTO[];
  projectFacts: ProjectFactDTO[];
  currentPlan: ActionPlanDTO | null;
  activityLog: AuditEventDTO[];
  files: FileAssetDTO[];
  recommendedActions: RecommendedActionDTO[];
  isProcessing: boolean;
  processingStatus: string;
  workflowStage: string;
  error: string | null;
}

export const defaultState: AppState = {
  currentProject: null,
  projects: [
    {
      id: "1",
      name: "Sunfield Solar 200",
      type: "Solar",
      capacityMW: 200,
      location: "Lancaster, CA",
      targetCOD: "2028",
      voltageLevel: "230 kV",
      status: "Analysis Complete",
      createdAt: "2026-04-15",
    },
    {
      id: "2",
      name: "Prairie Wind 150",
      type: "Wind",
      capacityMW: 150,
      location: "Amarillo, TX",
      targetCOD: "2029",
      voltageLevel: "115 kV",
      status: "Draft",
      createdAt: "2026-05-01",
    },
    {
      id: "3",
      name: "GridStore BESS 100",
      type: "BESS",
      capacityMW: 100,
      location: "Phoenix, AZ",
      targetCOD: "2027",
      voltageLevel: "230 kV",
      status: "Analysis Complete",
      createdAt: "2026-05-08",
    },
  ],
  activeTab: "analysis",
  showNewProjectModal: false,
  userName: "Harsh",

  agenticProject: null,
  conversationHistory: [],
  openQuestions: [],
  projectFacts: [],
  currentPlan: null,
  activityLog: [],
  files: [],
  recommendedActions: [],
  isProcessing: false,
  processingStatus: "",
  workflowStage: "intake",
  error: null,
};

export type AppAction =
  | { type: "SET_PROJECT"; project: Project }
  | { type: "CLOSE_PROJECT" }
  | { type: "SET_TAB"; tab: AppState["activeTab"] }
  | { type: "TOGGLE_MODAL"; show: boolean }
  | { type: "ADD_PROJECT"; project: Project }
  // Agentic actions
  | { type: "SET_AGENTIC_PROJECT"; project: ProjectStateDTO }
  | { type: "SET_CONVERSATION"; history: ConversationTurnDTO[] }
  | { type: "ADD_CONVERSATION_TURN"; turn: ConversationTurnDTO }
  | { type: "SET_OPEN_QUESTIONS"; questions: OpenQuestionDTO[] }
  | { type: "SET_PROJECT_FACTS"; facts: ProjectFactDTO[] }
  | { type: "SET_PLAN"; plan: ActionPlanDTO | null }
  | { type: "SET_ACTIVITY_LOG"; events: AuditEventDTO[] }
  | { type: "SET_FILES"; files: FileAssetDTO[] }
  | { type: "SET_RECOMMENDED_ACTIONS"; actions: RecommendedActionDTO[] }
  | { type: "SET_PROCESSING"; isProcessing: boolean; status?: string }
  | { type: "SET_WORKFLOW_STAGE"; stage: string }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "UPDATE_FROM_ORCHESTRATOR"; payload: {
      projectState: ProjectStateDTO;
      conversationHistory?: ConversationTurnDTO[];
      openQuestions?: OpenQuestionDTO[];
      plan?: ActionPlanDTO;
      workflowStage?: string;
    } };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_PROJECT":
      return { ...state, currentProject: action.project, activeTab: "analysis" };
    case "CLOSE_PROJECT":
      return {
        ...state,
        currentProject: null,
        agenticProject: null,
        conversationHistory: [],
        openQuestions: [],
        projectFacts: [],
        currentPlan: null,
        files: [],
        recommendedActions: [],
        activityLog: [],
        workflowStage: "intake",
        error: null,
      };
    case "SET_TAB":
      return { ...state, activeTab: action.tab };
    case "TOGGLE_MODAL":
      return { ...state, showNewProjectModal: action.show };
    case "ADD_PROJECT":
      return {
        ...state,
        projects: [action.project, ...state.projects],
        currentProject: action.project,
        activeTab: "workspace",
        showNewProjectModal: false,
      };
    case "SET_AGENTIC_PROJECT":
      return { ...state, agenticProject: action.project };
    case "SET_CONVERSATION":
      return { ...state, conversationHistory: action.history };
    case "ADD_CONVERSATION_TURN":
      return { ...state, conversationHistory: [...state.conversationHistory, action.turn] };
    case "SET_OPEN_QUESTIONS":
      return { ...state, openQuestions: action.questions };
    case "SET_PROJECT_FACTS":
      return { ...state, projectFacts: action.facts };
    case "SET_PLAN":
      return {
        ...state,
        currentPlan: action.plan,
        recommendedActions: action.plan?.actions ?? state.recommendedActions,
      };
    case "SET_ACTIVITY_LOG":
      return { ...state, activityLog: action.events };
    case "SET_FILES":
      return { ...state, files: action.files };
    case "SET_RECOMMENDED_ACTIONS":
      return { ...state, recommendedActions: action.actions };
    case "SET_PROCESSING":
      return {
        ...state,
        isProcessing: action.isProcessing,
        processingStatus: action.status ?? (action.isProcessing ? state.processingStatus : ""),
      };
    case "SET_WORKFLOW_STAGE":
      return { ...state, workflowStage: action.stage };
    case "SET_ERROR":
      return { ...state, error: action.error };
    case "UPDATE_FROM_ORCHESTRATOR": {
      const p = action.payload;
      return {
        ...state,
        agenticProject: p.projectState,
        files: p.projectState.files,
        projectFacts: p.projectState.facts,
        openQuestions: p.openQuestions ?? p.projectState.openQuestions,
        currentPlan: p.plan ?? p.projectState.currentPlan ?? state.currentPlan,
        recommendedActions: p.projectState.recommendedActions,
        workflowStage: p.workflowStage ?? p.projectState.workflowStage,
        conversationHistory: p.projectState.conversationHistory,
        isProcessing: false,
        processingStatus: "",
      };
    }
    default:
      return state;
  }
}

export const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}>({ state: defaultState, dispatch: () => {} });

export function useApp() {
  return useContext(AppContext);
}
