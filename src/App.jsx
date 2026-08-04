import React from "react";
import Sidebar from "./components/Sidebar";
import TaskList from "./components/TaskList";
import AlertOverlay from "./components/AlertOverlay";
import WindowControls from "./components/WindowControls";
import { RemindersProvider } from "./context/RemindersContext";

function App() {
  const isAlertWindow = window.location.search.includes("alert=true");

  if (isAlertWindow) {
    // Override global body background for the transparent alert window
    document.body.style.backgroundColor = "transparent";
    return <AlertOverlay />;
  }

  return (
    <RemindersProvider>
      <div className="flex h-screen w-screen overflow-hidden bg-linear-to-br  from-slate-950 via-slate-900 to-black text-gray-200 font-sans relative">
        {/* Title bar drag region for the frameless window, avoiding overlapping content */}
        <div className="drag-region absolute top-0 left-0 right-0 h-10 z-50">
          <WindowControls />
        </div>

        {/* Sidebar acts as a left pane */}
        <Sidebar />

        {/* TaskList acts as a right pane */}
        <TaskList />
      </div>
    </RemindersProvider>
  );
}

export default App;
