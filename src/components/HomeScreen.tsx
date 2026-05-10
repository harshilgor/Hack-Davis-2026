"use client";

import { Button, Card, Input, Label, TextField } from "@heroui/react";
import { useApp, Project } from "@/store/useStore";
import { useState, useRef, useCallback } from "react";
import * as api from "@/lib/api-client";

export default function HomeScreen() {
  const { state, dispatch } = useApp();
  const [query, setQuery] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isStarting, setIsStarting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (!text && pendingFiles.length === 0) return;

    setIsStarting(true);

    try {
      const backendProject = await api.createProject({
        name: text.slice(0, 60) || "New Project",
        type: "Other",
      });

      const legacyProject: Project = {
        id: backendProject.id,
        name: backendProject.name,
        type: backendProject.type,
        capacityMW: backendProject.capacityMW ?? 0,
        location: backendProject.location ?? "",
        status: "Draft",
        createdAt: backendProject.createdAt,
      };

      dispatch({ type: "ADD_PROJECT", project: legacyProject });
      dispatch({ type: "SET_AGENTIC_PROJECT", project: backendProject });

      if (pendingFiles.length > 0) {
        const uploaded = await api.uploadFiles(backendProject.id, pendingFiles);
        dispatch({ type: "SET_FILES", files: uploaded });
        setPendingFiles([]);
      }

      if (text) {
        dispatch({ type: "SET_PROCESSING", isProcessing: true, status: "Analyzing your request..." });
        const result = await api.sendMessage(backendProject.id, text);
        dispatch({
          type: "UPDATE_FROM_ORCHESTRATOR",
          payload: {
            projectState: result.projectState,
            openQuestions: result.openQuestions,
            plan: result.plan,
            workflowStage: result.workflowStage,
          },
        });
      }
    } catch (err) {
      dispatch({ type: "SET_ERROR", error: err instanceof Error ? err.message : "Failed to start project" });
      dispatch({ type: "SET_PROCESSING", isProcessing: false });
    } finally {
      setIsStarting(false);
    }
  }, [query, pendingFiles, dispatch]);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) setPendingFiles((prev) => [...prev, ...files]);
    e.target.value = "";
  }

  async function handleOpenExisting(project: Project) {
    dispatch({ type: "SET_PROJECT", project });

    try {
      const fullState = await api.getProject(project.id);
      dispatch({ type: "SET_AGENTIC_PROJECT", project: fullState });
      dispatch({ type: "SET_TAB", tab: "workspace" });
    } catch {
      // Fallback: project may not exist in backend (legacy seed data), just open normally
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-2xl -mt-20">
        <h1 className="text-2xl font-normal text-white mb-1">
          Hi {state.userName}.
        </h1>
        <p className="text-sm text-[#999] mb-8">
          Analyze your interconnection project.
        </p>

        <form onSubmit={handleSubmit} className="relative mb-2">
          <TextField className="w-full">
            <Label className="sr-only">Project query</Label>
            <div className="relative">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe your project or paste a location..."
                className="w-full !border-[#555] pr-10 text-sm"
                disabled={isStarting}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] hover:text-white cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                </svg>
              </button>
              <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} />
            </div>
          </TextField>
        </form>

        {pendingFiles.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {pendingFiles.map((f, i) => (
              <span key={i} className="text-[10px] text-[#999] border border-[#555] px-2 py-0.5 flex items-center gap-1">
                {f.name}
                <button
                  onClick={() => setPendingFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="text-[#666] hover:text-white cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        <p className="text-[10px] text-[#666] mb-12">
          Supported files: PDF, DXF, IFC, CSV, RAW, DYMAC, SAV. Attach files to auto-extract data.
        </p>

        {isStarting && (
          <div className="text-center py-4">
            <p className="text-sm text-[#999] animate-pulse">Setting up your project...</p>
          </div>
        )}

        {state.projects.length > 0 && !isStarting ? (
          <div>
            <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
              Recent Projects
            </p>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {state.projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleOpenExisting(project)}
                  className="shrink-0 min-w-[200px] text-left cursor-pointer"
                >
                  <Card className="px-4 py-3 !rounded-none h-full">
                    <p className="text-sm text-white mb-1">{project.name}</p>
                    <p className="text-xs text-[#999] mb-2">{project.location}</p>
                    <p className="text-[10px] text-[#666]">{project.status}</p>
                  </Card>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
