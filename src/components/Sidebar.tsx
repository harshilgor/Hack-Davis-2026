"use client";

import { Button } from "@heroui/react";
import { useApp, AppState } from "@/store/useStore";

const TABS: { key: AppState["activeTab"]; label: string }[] = [
  { key: "workspace", label: "Workspace" },
  { key: "analysis", label: "Analysis" },
  { key: "input", label: "Input" },
  { key: "output", label: "Output" },
];

export default function Sidebar() {
  const { state, dispatch } = useApp();
  const project = state.currentProject;
  if (!project) return null;

  const stageLabel = state.agenticProject
    ? state.workflowStage.replace(/_/g, " ")
    : null;

  return (
    <aside className="w-[200px] shrink-0 border-r border-[#333] flex flex-col bg-black">
      <div className="px-4 pt-4 pb-5">
        <p className="text-sm text-white leading-tight">{project.name}</p>
        <p className="text-xs text-[#999] mt-0.5">{project.location}</p>
        {stageLabel && (
          <p className="text-[10px] text-[#555] mt-1 capitalize">{stageLabel}</p>
        )}
      </div>

      <nav className="flex-1 flex flex-col gap-0.5">
        {TABS.map((tab) => (
          <Button
            key={tab.key}
            variant="ghost"
            size="sm"
            onPress={() => dispatch({ type: "SET_TAB", tab: tab.key })}
            className={`!justify-start !rounded-none px-4 py-2 ${
              state.activeTab === tab.key
                ? "!text-white border-l-2 !border-l-white"
                : "!text-[#999] border-l-2 border-l-transparent"
            }`}
          >
            {tab.label}
          </Button>
        ))}
      </nav>

      {/* Quick stats */}
      {state.agenticProject && (
        <div className="px-4 py-3 border-t border-[#333] space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-[#666]">Files</span>
            <span className="text-[#999]">{state.files.length}</span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-[#666]">Facts</span>
            <span className="text-[#999]">{state.projectFacts.length}</span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-[#666]">Questions</span>
            <span className="text-[#999]">{state.openQuestions.filter((q) => !q.isResolved).length}</span>
          </div>
        </div>
      )}

      <div className="px-4 py-3 flex items-center gap-2">
        <span className="text-xs text-[#666]">{state.userName}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="1.5">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      </div>
    </aside>
  );
}
