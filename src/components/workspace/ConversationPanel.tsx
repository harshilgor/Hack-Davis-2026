"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button, Input, Label, TextField } from "@heroui/react";
import { useApp } from "@/store/useStore";
import * as api from "@/lib/api-client";

export default function ConversationPanel() {
  const { state, dispatch } = useApp();
  const [message, setMessage] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.conversationHistory]);

  const handleSend = useCallback(async () => {
    const text = message.trim();
    if (!text && pendingFiles.length === 0) return;
    if (!state.agenticProject) return;

    const projectId = state.agenticProject.id;

    dispatch({ type: "SET_PROCESSING", isProcessing: true, status: "Processing your request..." });
    dispatch({ type: "SET_ERROR", error: null });
    setMessage("");

    try {
      if (pendingFiles.length > 0) {
        dispatch({ type: "SET_PROCESSING", isProcessing: true, status: "Uploading files..." });
        const uploaded = await api.uploadFiles(projectId, pendingFiles);
        dispatch({ type: "SET_FILES", files: [...state.files, ...uploaded] });
        setPendingFiles([]);
      }

      if (text) {
        dispatch({
          type: "ADD_CONVERSATION_TURN",
          turn: { id: `temp_${Date.now()}`, projectId, role: "user", content: text, createdAt: new Date().toISOString() },
        });

        dispatch({ type: "SET_PROCESSING", isProcessing: true, status: "Analyzing..." });
        const result = await api.sendMessage(projectId, text);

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
      dispatch({ type: "SET_ERROR", error: err instanceof Error ? err.message : "Something went wrong" });
      dispatch({ type: "SET_PROCESSING", isProcessing: false });
    }
  }, [message, pendingFiles, state.agenticProject, state.files, dispatch]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      setPendingFiles((prev) => [...prev, ...files]);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setPendingFiles((prev) => [...prev, ...files]);
    }
    e.target.value = "";
  }

  return (
    <div
      className="flex flex-col h-full"
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleFileDrop}
    >
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {state.conversationHistory.length === 0 && !state.isProcessing && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-sm text-[#999] mb-1">
                Describe what you want to do with your project.
              </p>
              <p className="text-[10px] text-[#666]">
                Try: &quot;Analyze my interconnection files&quot; or &quot;Prepare PSS/E inputs&quot;
              </p>
            </div>
          </div>
        )}

        {state.conversationHistory.map((turn) => (
          <div
            key={turn.id}
            className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] px-3 py-2 text-sm whitespace-pre-wrap ${
                turn.role === "user"
                  ? "bg-white text-black"
                  : turn.role === "system"
                    ? "border border-[#555] text-[#999]"
                    : "border border-[#333] text-[#ccc]"
              }`}
            >
              {turn.content}
            </div>
          </div>
        ))}

        {state.isProcessing && (
          <div className="flex justify-start">
            <div className="border border-[#333] px-3 py-2 text-sm text-[#666]">
              <span className="inline-block animate-pulse">{state.processingStatus || "Thinking..."}</span>
            </div>
          </div>
        )}

        {state.error && (
          <div className="border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-400">
            {state.error}
          </div>
        )}
      </div>

      {/* Pending files */}
      {pendingFiles.length > 0 && (
        <div className="px-4 py-2 border-t border-[#333] flex flex-wrap gap-2">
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

      {/* Input area */}
      <div className={`p-3 border-t ${dragOver ? "border-white bg-[#111]" : "border-[#333]"}`}>
        <div className="flex items-end gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 p-2 text-[#666] hover:text-white cursor-pointer"
            title="Attach files"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
            </svg>
          </button>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} />

          <div className="flex-1">
            <TextField className="w-full">
              <Label className="sr-only">Message</Label>
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={state.isProcessing ? "Processing..." : "Describe your request..."}
                disabled={state.isProcessing}
                className="w-full !border-[#555] text-sm"
              />
            </TextField>
          </div>

          <Button
            variant="primary"
            size="sm"
            onPress={handleSend}
            isDisabled={state.isProcessing || (!message.trim() && pendingFiles.length === 0)}
            isPending={state.isProcessing}
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
