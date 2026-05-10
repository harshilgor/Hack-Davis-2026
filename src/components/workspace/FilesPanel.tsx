"use client";

import { useApp } from "@/store/useStore";

const STATUS_COLORS: Record<string, string> = {
  registered: "text-[#999]",
  classifying: "text-yellow-500",
  classified: "text-blue-400",
  parsing: "text-yellow-500",
  parsed: "text-blue-400",
  extracting: "text-yellow-500",
  extracted: "text-green-500",
  failed: "text-red-500",
};

export default function FilesPanel() {
  const { state } = useApp();

  if (state.files.length === 0) return null;

  return (
    <div className="border-b border-[#333] p-4">
      <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
        Files ({state.files.length})
      </p>
      <div className="space-y-1.5">
        {state.files.map((file) => (
          <div key={file.id} className="flex items-center gap-2 text-xs">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="1.5">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14,2 14,8 20,8" />
            </svg>
            <span className="text-white truncate flex-1">{file.fileName}</span>
            <span className="text-[10px] text-[#666] shrink-0">{file.role.replace(/_/g, " ")}</span>
            <span className={`text-[10px] shrink-0 ${STATUS_COLORS[file.status] ?? "text-[#666]"}`}>
              {file.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
