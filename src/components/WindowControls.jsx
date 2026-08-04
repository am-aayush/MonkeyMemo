import React from 'react';
import { X, Minus, Maximize2 } from 'lucide-react';
import { useReminders } from '../context/RemindersContext';

export default function WindowControls() {
  const { isTaskDetailOpen } = useReminders();

  const handleMinimize = () => {
    if (window.api && window.api.minimizeWindow) {
      window.api.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (window.api && window.api.maximizeWindow) {
      window.api.maximizeWindow();
    }
  };

  const handleClose = () => {
    if (window.api && window.api.closeWindow) {
      window.api.closeWindow();
    }
  };

  if (isTaskDetailOpen) return null;

  return (
    <div className="absolute top-0 right-0 h-10 px-4 flex items-center gap-2 z-50 no-drag-region">
      {/* Minimize (Yellow) */}
      <button 
        onClick={handleMinimize}
        className="w-3.5 h-3.5 rounded-full bg-[#ffbd2e] flex items-center justify-center hover:opacity-80 transition-opacity outline-none cursor-pointer"
        title="Minimize"
      >
        <Minus className="w-2.5 h-2.5 text-[#995700]" strokeWidth={3} />
      </button>

      {/* Maximize (Green) */}
      <button 
        onClick={handleMaximize}
        className="w-3.5 h-3.5 rounded-full bg-[#27c93f] flex items-center justify-center hover:opacity-80 transition-opacity outline-none cursor-pointer"
        title="Maximize"
      >
        <Maximize2 className="w-2 h-2 text-[#006500]" strokeWidth={3} />
      </button>

      {/* Close (Red) */}
      <button 
        onClick={handleClose}
        className="w-3.5 h-3.5 rounded-full bg-[#ff5f56] flex items-center justify-center hover:opacity-80 transition-opacity outline-none cursor-pointer"
        title="Close"
      >
        <X className="w-2.5 h-2.5 text-[#8b0000]" strokeWidth={3} />
      </button>
    </div>
  );
}
