"use client";

import { useState } from "react";
import { Button, Input, Label, TextField } from "@heroui/react";
import { useApp } from "@/store/useStore";
import * as api from "@/lib/api-client";

export default function QuestionsPanel() {
  const { state, dispatch } = useApp();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);

  const unresolvedQuestions = state.openQuestions.filter((q) => !q.isResolved);
  if (unresolvedQuestions.length === 0) return null;

  async function handleAnswer(questionId: string) {
    const answer = answers[questionId]?.trim();
    if (!answer || !state.agenticProject) return;

    setSubmitting(questionId);
    try {
      await api.answerQuestion(state.agenticProject.id, questionId, answer);

      dispatch({
        type: "SET_OPEN_QUESTIONS",
        questions: state.openQuestions.map((q) =>
          q.id === questionId ? { ...q, isResolved: true, answer } : q,
        ),
      });

      setAnswers((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    } catch (err) {
      dispatch({ type: "SET_ERROR", error: err instanceof Error ? err.message : "Failed to submit answer" });
    } finally {
      setSubmitting(null);
    }
  }

  const priorityColors: Record<string, string> = {
    blocking: "border-l-red-500",
    high: "border-l-orange-500",
    medium: "border-l-yellow-500",
    low: "border-l-[#555]",
  };

  return (
    <div className="border-b border-[#333] p-4">
      <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
        Questions ({unresolvedQuestions.length})
      </p>
      <div className="space-y-3">
        {unresolvedQuestions.map((q) => (
          <div
            key={q.id}
            className={`border-l-2 pl-3 ${priorityColors[q.priority] ?? "border-l-[#555]"}`}
          >
            <p className="text-xs text-white mb-1">{q.question}</p>
            {q.context && (
              <p className="text-[10px] text-[#666] mb-2">{q.context}</p>
            )}
            <div className="flex gap-2">
              <TextField className="flex-1">
                <Label className="sr-only">Answer</Label>
                <Input
                  value={answers[q.id] || ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Type your answer..."
                  className="!text-xs !py-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAnswer(q.id);
                  }}
                />
              </TextField>
              <Button
                variant="outline"
                size="sm"
                onPress={() => handleAnswer(q.id)}
                isDisabled={!answers[q.id]?.trim() || submitting === q.id}
                isPending={submitting === q.id}
                className="!text-[10px] !px-2 shrink-0"
              >
                Submit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
