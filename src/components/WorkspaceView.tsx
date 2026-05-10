"use client";

import { useApp } from "@/store/useStore";
import ConversationPanel from "./workspace/ConversationPanel";
import ProjectStatePanel from "./workspace/ProjectStatePanel";
import FilesPanel from "./workspace/FilesPanel";
import QuestionsPanel from "./workspace/QuestionsPanel";
import PlanPanel from "./workspace/PlanPanel";
import ActivityPanel from "./workspace/ActivityPanel";

export default function WorkspaceView() {
  const { state } = useApp();
  const project = state.agenticProject;

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Left: Conversation */}
      <div className="w-[55%] flex flex-col border-r border-[#333] overflow-hidden">
        <ConversationPanel />
      </div>

      {/* Right: State Panels */}
      <div className="w-[45%] flex flex-col overflow-y-auto">
        {project && <ProjectStatePanel />}
        <FilesPanel />
        {state.openQuestions.length > 0 && <QuestionsPanel />}
        {state.currentPlan && <PlanPanel />}
        <ActivityPanel />
      </div>
    </div>
  );
}
