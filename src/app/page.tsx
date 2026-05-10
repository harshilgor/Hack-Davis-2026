"use client";

import { useReducer } from "react";
import { AppContext, appReducer, defaultState } from "@/store/useStore";
import TopBar from "@/components/TopBar";
import HomeScreen from "@/components/HomeScreen";
import NewProjectModal from "@/components/NewProjectModal";
import Sidebar from "@/components/Sidebar";
import AnalysisTab from "@/components/AnalysisTab";
import InputTab from "@/components/InputTab";
import OutputTab from "@/components/OutputTab";
import WorkspaceView from "@/components/WorkspaceView";

export default function Page() {
  const [state, dispatch] = useReducer(appReducer, defaultState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div className="h-screen flex flex-col bg-black">
        <TopBar />
        <NewProjectModal />
        {!state.currentProject ? (
          <HomeScreen />
        ) : (
          <div className="flex flex-1 overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-hidden">
              {state.activeTab === "workspace" && <WorkspaceView />}
              {state.activeTab === "analysis" && <AnalysisTab />}
              {state.activeTab === "input" && <InputTab />}
              {state.activeTab === "output" && <OutputTab />}
            </main>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}
