"use client";

import { useApp } from "@/store/useStore";
import { useEffect, useState, useCallback } from "react";
import * as api from "@/lib/api-client";

const ACTION_LABELS: Record<string, string> = {
  project_created: "Project created",
  file_uploaded: "File uploaded",
  file_classified: "File classified",
  extraction_started: "Extraction started",
  extraction_completed: "Extraction completed",
  intent_classified: "Intent classified",
  clarification_asked: "Questions generated",
  clarification_answered: "Question answered",
  plan_generated: "Plan generated",
  artifact_created: "Artifact created",
  workflow_transition: "Workflow advanced",
  conversation_turn: "Message",
  gemini_call: "AI analysis",
  gemini_validation_failure: "AI validation issue",
};

export default function ActivityPanel() {
  const { state, dispatch } = useApp();
  const [expanded, setExpanded] = useState(false);

  const fetchActivity = useCallback(async () => {
    if (!state.agenticProject) return;
    try {
      const events = await api.getActivityLog(state.agenticProject.id, 20);
      dispatch({ type: "SET_ACTIVITY_LOG", events });
    } catch {
      // Non-critical — silently ignore
    }
  }, [state.agenticProject, dispatch]);

  useEffect(() => {
    fetchActivity();
  }, [state.conversationHistory.length, fetchActivity]);

  if (state.activityLog.length === 0) return null;

  const displayEvents = expanded ? state.activityLog : state.activityLog.slice(-5);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] text-[#666] uppercase tracking-widest">
          Activity
        </p>
        {state.activityLog.length > 5 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[10px] text-[#666] hover:text-white cursor-pointer"
          >
            {expanded ? "Show less" : `Show all (${state.activityLog.length})`}
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {displayEvents.map((event) => {
          const time = new Date(event.timestamp);
          const timeStr = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          return (
            <div key={event.id} className="flex items-baseline gap-2 text-[11px]">
              <span className="text-[#555] shrink-0 w-[45px] text-right">{timeStr}</span>
              <span className="text-[#999]">
                {ACTION_LABELS[event.action] ?? event.action.replace(/_/g, " ")}
              </span>
              {event.details && typeof event.details === "object" && "fileName" in event.details && (
                <span className="text-[#666] truncate">{String(event.details.fileName)}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
