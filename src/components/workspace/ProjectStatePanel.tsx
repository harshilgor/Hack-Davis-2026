"use client";

import { useApp } from "@/store/useStore";

const STAGE_LABELS: Record<string, string> = {
  intake: "Intake",
  file_registration: "File Registration",
  file_classification: "File Classification",
  extraction: "Extracting Data",
  intent_classification: "Understanding Request",
  state_synthesis: "Synthesizing State",
  missing_info_detection: "Checking Completeness",
  clarification: "Awaiting Clarification",
  planning: "Planning",
  downstream_handoff: "Preparing Handoff",
  artifact_generation: "Generating Artifacts",
  review: "Review",
  complete: "Complete",
};

const STAGE_ORDER = [
  "intake", "file_registration", "file_classification",
  "extraction", "state_synthesis", "clarification",
  "planning", "artifact_generation", "complete",
];

export default function ProjectStatePanel() {
  const { state } = useApp();
  const project = state.agenticProject;
  if (!project) return null;

  const currentStageIdx = STAGE_ORDER.indexOf(state.workflowStage);
  const completenessEstimate = Math.min(
    100,
    Math.round(((currentStageIdx + 1) / STAGE_ORDER.length) * 100),
  );

  return (
    <div className="border-b border-[#333] p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] text-[#666] uppercase tracking-widest">
          Project State
        </p>
        <span className="text-[10px] text-[#666]">
          {STAGE_LABELS[state.workflowStage] || state.workflowStage}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-[#222] mb-4">
        <div
          className="h-full bg-white transition-all duration-500"
          style={{ width: `${completenessEstimate}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <span className="text-[#666]">Name</span>
          <p className="text-white">{project.name}</p>
        </div>
        <div>
          <span className="text-[#666]">Type</span>
          <p className="text-white">{project.type}</p>
        </div>
        {project.capacityMW && (
          <div>
            <span className="text-[#666]">Capacity</span>
            <p className="text-white">{project.capacityMW} MW</p>
          </div>
        )}
        {project.location && (
          <div>
            <span className="text-[#666]">Location</span>
            <p className="text-white">{project.location}</p>
          </div>
        )}
        {project.voltageLevel && (
          <div>
            <span className="text-[#666]">Voltage</span>
            <p className="text-white">{project.voltageLevel}</p>
          </div>
        )}
        {project.targetCOD && (
          <div>
            <span className="text-[#666]">Target COD</span>
            <p className="text-white">{project.targetCOD}</p>
          </div>
        )}
      </div>

      {/* Extracted facts summary */}
      {state.projectFacts.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] text-[#666] uppercase tracking-widest mb-2">
            Extracted Facts ({state.projectFacts.length})
          </p>
          <div className="space-y-1 max-h-[120px] overflow-y-auto">
            {state.projectFacts.slice(0, 10).map((fact) => (
              <div key={fact.id} className="flex items-baseline gap-2 text-[11px]">
                <span className="text-[#666] shrink-0">{fact.key}</span>
                <span className="text-white truncate">{String(fact.value)}</span>
                <span className={`shrink-0 text-[9px] ${
                  fact.confidence.level === "high" ? "text-green-600" :
                  fact.confidence.level === "medium" ? "text-yellow-600" :
                  "text-red-600"
                }`}>
                  {fact.confidence.level}
                </span>
              </div>
            ))}
            {state.projectFacts.length > 10 && (
              <p className="text-[10px] text-[#555]">
                +{state.projectFacts.length - 10} more
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
