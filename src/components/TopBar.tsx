"use client";

import { Button } from "@heroui/react";
import { useApp } from "@/store/useStore";

export default function TopBar() {
  const { state, dispatch } = useApp();

  return (
    <header className="flex items-center justify-between px-5 h-12 border-b border-[#333] shrink-0">
      <button
        onClick={() => dispatch({ type: "CLOSE_PROJECT" })}
        className="text-sm font-normal text-white tracking-wide cursor-pointer bg-transparent border-none"
      >
        QueueBreaker AI
      </button>
      {!state.currentProject && (
        <Button
          size="sm"
          variant="primary"
          onPress={() => dispatch({ type: "TOGGLE_MODAL", show: true })}
        >
          New Project
        </Button>
      )}
      {state.currentProject && (
        <Button
          size="sm"
          variant="ghost"
          onPress={() => dispatch({ type: "CLOSE_PROJECT" })}
        >
          Close Project
        </Button>
      )}
    </header>
  );
}
