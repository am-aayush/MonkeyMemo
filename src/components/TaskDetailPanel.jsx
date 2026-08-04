import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Calendar, Clock, MapPin, Flag, Repeat, BellRing, CheckCircle2, Circle } from 'lucide-react';
import { useReminders } from '../context/RemindersContext';
import ConfirmModal from './ConfirmModal';

export default function TaskDetailPanel({ task, onClose, onEdit }) {
  const { toggleTaskComplete, deleteTask } = useReminders();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  
  if (!task) return null;
  
  const isHighPriority = task.isHighPriority || task.priorityType === "high";

  const panelContent = (
    <>
      {/* Overlay to close when clicking outside */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-9990 transition-opacity" 
        onClick={onClose}
      />
      
      {/* Panel */}
      <div className="fixed top-0 right-0 bottom-0 w-80 md:w-96 bg-gray-900/90 backdrop-blur-3xl shadow-2xl z-9999 flex flex-col transform transition-transform duration-300 border-l border-white/10">
        {/* Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-white/10 no-drag-region">
          <div className="flex gap-2">
            <button 
              onClick={() => toggleTaskComplete(task._id, !task.isCompleted)}
              className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors cursor-pointer text-sm font-medium">
              {task.isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-apple-blue" />
              ) : (
                <Circle className="w-5 h-5" />
              )}
              {task.isCompleted ? "Completed" : "Mark Complete"}
            </button>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-gray-400 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 no-drag-region">
          <div className="mb-8">
            <h2 className={`text-2xl font-bold mb-3 ${task.isCompleted ? 'text-gray-500 line-through' : 'text-gray-100'}`}>
              {isHighPriority && <span className="text-apple-orange mr-2">!!</span>}
              {task.title}
            </h2>
            {task.listId && (
              <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-apple-blue/10 text-apple-blue border border-apple-blue/20">
                {task.listId.name || 'List'}
              </div>
            )}
          </div>
          
          <div className="space-y-6">
            {/* Notes Section */}
            {task.notes && (
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                <h4 className="text-xs uppercase tracking-wider text-gray-500 font-bold mb-2">Notes</h4>
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{task.notes}</p>
              </div>
            )}
            
            {/* Details Grid */}
            <div className="bg-white/5 rounded-2xl border border-white/5 overflow-hidden">
              {(task.date || task.time !== '12:00') && (
                <div className="flex items-center gap-4 p-4 border-b border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Due Date</div>
                    <div className="text-sm text-gray-200 font-medium">
                      {task.date || 'Any day'} {task.time !== '12:00' && `at ${task.time}`}
                    </div>
                  </div>
                </div>
              )}
              
              {task.place && (
                <div className="flex items-center gap-4 p-4 border-b border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Location</div>
                    <div className="text-sm text-gray-200 font-medium">{task.place}</div>
                  </div>
                </div>
              )}
              
              {isHighPriority && (
                <div className="flex items-center gap-4 p-4 border-b border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Flag className="w-5 h-5 text-orange-400" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Priority</div>
                    <div className="text-sm text-gray-200 font-medium">High Priority</div>
                  </div>
                </div>
              )}
              
              {task.repeatConfig && task.repeatConfig.unit !== 'none' && (
                <div className="flex items-center gap-4 p-4 border-b border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <Repeat className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Repeat</div>
                    <div className="text-sm text-gray-200 font-medium">
                      Every {task.repeatConfig.interval} {task.repeatConfig.unit}
                    </div>
                  </div>
                </div>
              )}
              
              {task.earlyAlert && task.earlyAlert.type !== 'none' && (
                <div className="flex items-center gap-4 p-4">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                    <BellRing className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Early Alert</div>
                    <div className="text-sm text-gray-200 font-medium">
                      {task.earlyAlert.type === 'custom' ? task.earlyAlert.customDateTime : task.earlyAlert.type}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Fallback if nothing else */}
              {!task.date && task.time === '12:00' && !task.place && !isHighPriority && (!task.repeatConfig || task.repeatConfig.unit === 'none') && (!task.earlyAlert || task.earlyAlert.type === 'none') && (
                <div className="p-6 text-center">
                  <div className="inline-flex w-12 h-12 rounded-full bg-white/5 items-center justify-center mb-3">
                    <Clock className="w-6 h-6 text-gray-500" />
                  </div>
                  <div className="text-sm text-gray-400 font-medium">No additional details for this task.</div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Footer Actions */}
        <div className="p-6 border-t border-white/10 flex gap-3 no-drag-region bg-black/40">
          <button 
            onClick={() => {
              onEdit(task);
            }} 
            className="flex-1 bg-apple-blue hover:bg-blue-500 text-white font-semibold py-3 rounded-xl shadow-[0_0_15px_rgba(10,132,255,0.3)] transition-all cursor-pointer"
          >
            Edit Task
          </button>
          <button 
            onClick={() => {
              setConfirmDeleteOpen(true);
            }} 
            className="px-5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white font-semibold py-3 rounded-xl transition-all cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>

      <ConfirmModal 
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          deleteTask(task._id);
          onClose();
        }}
        title="Delete Task"
        message="Are you sure you want to permanently delete this task? This action cannot be undone."
      />
    </>
  );

  return createPortal(panelContent, document.body);
}
