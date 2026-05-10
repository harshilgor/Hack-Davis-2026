"use client";

import { useApp } from "@/store/useStore";

const CATEGORY_LABELS: Record<string, string> = {
  data_collection: "Data",
  analysis: "Analysis",
  psse_preparation: "PSS/E",
  review: "Review",
  documentation: "Docs",
  coordination: "Coord",
  validation: "Valid",
};

export default function PlanPanel() {
  const { state } = useApp();
  const plan = state.currentPlan;
  if (!plan) return null;

  return (
    <div className="border-b border-[#333] p-4">
      <p className="text-[10px] text-[#666] uppercase tracking-widest mb-2">
        Action Plan
      </p>
      <p className="text-xs text-[#999] mb-3">{plan.summary}</p>

      <div className="space-y-2">
        {plan.actions.map((action, i) => (
          <div key={action.id} className="flex items-start gap-2">
            <span className="text-[10px] text-[#555] mt-0.5 shrink-0 w-4 text-right">
              {i + 1}.
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className={`text-xs ${action.isComplete ? "text-[#666] line-through" : "text-white"}`}>
                  {action.title}
                </p>
                <span className="text-[9px] text-[#555] border border-[#333] px-1">
                  {CATEGORY_LABELS[action.category] || action.category}
                </span>
              </div>
              <p className="text-[10px] text-[#666] mt-0.5">{action.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
