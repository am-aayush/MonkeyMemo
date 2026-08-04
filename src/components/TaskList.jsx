import React, { useState } from "react";
import { Plus, Check, Pencil, Trash2, ClipboardList, Info, List as ListIcon, MoreHorizontal } from "lucide-react";
import { useReminders } from "../context/RemindersContext";
import AddTaskModal from "./AddTaskModal";
import TaskDetailPanel from "./TaskDetailPanel";
import ConfirmModal from "./ConfirmModal";

export default function TaskList() {
  const {
    lists,
    tasks,
    selectedList,
    addTask,
    editTask,
    deleteList,
    deleteTask,
    searchQuery,
    setIsTaskDetailOpen,
  } = useReminders();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  React.useEffect(() => {
    setIsTaskDetailOpen(!!selectedTask);
    return () => setIsTaskDetailOpen(false); // Cleanup on unmount
  }, [selectedTask, setIsTaskDetailOpen]);

  // Determine title and filter tasks based on selectedList or search
  let title = selectedList;
  let filteredTasks = [];
  let isGrouped = false;

  if (searchQuery && searchQuery.trim() !== "") {
    title = "Search Results";
    const lowerQuery = searchQuery.toLowerCase();
    filteredTasks = tasks.filter(
      (t) =>
        (t.title && t.title.toLowerCase().includes(lowerQuery)) ||
        (t.notes && t.notes.toLowerCase().includes(lowerQuery)),
    );
    isGrouped = false;
  } else if (selectedList === "All") {
    title = "All";
    filteredTasks = tasks;
    isGrouped = true;
  } else if (selectedList === "Today") {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const currentDate = `${year}-${month}-${day}`;
    title = "Today";
    filteredTasks = tasks.filter((t) => t.date === currentDate);
  } else if (selectedList === "Scheduled") {
    title = "Scheduled";
    filteredTasks = tasks.filter((t) => t.date);
  } else if (selectedList === "Flagged") {
    title = "Flagged";
    filteredTasks = tasks.filter(
      (t) => t.isHighPriority || t.priorityType === "high",
    );
  } else {
    // It's a specific list ID
    const listObj = lists.find((l) => l._id === selectedList);
    title = listObj ? listObj.name : "Unknown List";
    filteredTasks = tasks.filter(
      (t) =>
        t.listId &&
        (t.listId._id === selectedList || t.listId === selectedList),
    );
  }

  // Calculate completed count for the current view
  const completedTasksForView = filteredTasks.filter((t) => t.isCompleted);
  const completedCount = completedTasksForView.length;

  // Filter out completed tasks if the user hasn't toggled them on
  if (!showCompleted) {
    filteredTasks = filteredTasks.filter((t) => !t.isCompleted);
  }

  const handleClearCompleted = () => {
    if (completedCount === 0) return;
    setConfirmClearOpen(true);
  };

  const executeClearCompleted = () => {
    completedTasksForView.forEach((t) => deleteTask(t._id));
  };

  const handleAddTask = (taskPayload) => {
    if (editingTask) {
      editTask(editingTask._id, taskPayload);
      setEditingTask(null);
    } else {
      addTask(taskPayload);
    }
  };

  const handleEditClick = (task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingTask(null);
  };

  const isSystemList = [
    "All",
    "Today",
    "Scheduled",
    "Flagged",
    "Search Results",
  ].includes(title);

  return (
    <div className="flex-1 h-full backdrop-grayscale backdrop-blur-3xl bg-black/30 flex flex-col pt-12 px-8 overflow-y-auto relative">
      {/* Background blobs */}
      <div className="absolute z-[-1] -top-32 -left-24 h-96 w-96 rounded-full bg-purple-500/15 blur-3xl" />
      <div className="absolute z-[-1] bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl" />
      <div className="absolute z-[-1] top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/10 blur-3xl" />
      {/* Freshly Redesigned Header */}
      <div className="no-drag-region sticky top-0 z-30 -mx-8 px-8 pb-3 pt-2 bg-[#0a0a0a]/60 backdrop-blur-3xl border-b border-white/5 mb-8 shadow-sm">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-inner ${isSystemList ? 'bg-gray-800' : 'bg-apple-blue/20 border border-apple-blue/30'}`}>
                <ListIcon className={`w-5 h-5 ${isSystemList ? 'text-gray-400' : 'text-apple-blue'}`} />
              </div>
              <div className="flex flex-col">
                <h1 className={`text-2xl font-extrabold tracking-tight ${isSystemList ? "text-gray-100" : "text-white"}`}>
                  {title.trim().length > 25 ? title.trim().substring(0, 25) + "..." : title.trim()}
                </h1>
                <span className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-widest">
                  {filteredTasks.length} {filteredTasks.length === 1 ? 'Task' : 'Tasks'} Total
                </span>
              </div>
            </div>
            {!isSystemList && title !== "General" && (
              <button
                onClick={() => deleteList(selectedList)}
                className="text-gray-400 hover:text-red-400 p-2.5 rounded-xl hover:bg-red-500/10 transition-all cursor-pointer group"
                title="Delete List"
              >
                <Trash2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
              </button>
            )}
          </div>

          <div className="flex justify-between items-center w-full mt-2 pt-4 border-t border-white/5">
            <div className="flex items-center gap-3">
              <div className="px-3 py-1 bg-white/5 rounded-full text-xs font-semibold text-gray-400 border border-white/5">
                {completedCount} Completed
              </div>
              {completedCount > 0 && (
                <button
                  onClick={handleClearCompleted}
                  className="text-xs font-semibold text-gray-500 hover:text-red-400 transition-colors cursor-pointer px-2 py-1"
                >
                  Clear Completed
                </button>
              )}
            </div>
            <button
              onClick={() => setShowCompleted(!showCompleted)}
              className="text-sm px-4 py-1.5 rounded-full bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue font-semibold transition-colors cursor-pointer border border-apple-blue/20"
            >
              {showCompleted ? "Hide Completed" : "Show Completed"}
            </button>
          </div>
        </div>
      </div>

      <div className="no-drag-region space-y-6 pb-24">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-20 text-center p-8 bg-white/5 rounded-2xl border border-white/10 shadow-lg max-w-md mx-auto">
            <div className="bg-apple-blue/20 p-4 rounded-full mb-4">
              <ClipboardList className="w-10 h-10 text-apple-blue" />
            </div>
            <h3 className="text-xl font-bold text-gray-200 mb-2">
              No tasks yet
            </h3>
            <p className="text-sm text-gray-400 mb-6">
              Create a new task to keep track of what you need to do in this
              list.
            </p>
            <button
              onClick={() => !isSystemList && setIsModalOpen(true)}
              disabled={isSystemList}
              className={`flex items-center gap-2 bg-apple-blue hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors cursor-pointer
                ${isSystemList ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <Plus className="w-5 h-5" />
              <span>Create Task</span>
            </button>
          </div>
        ) : isGrouped ? (
          lists.map((list) => {
            const listTasks = filteredTasks.filter(
              (t) =>
                t.listId &&
                (t.listId._id === list._id || t.listId === list._id),
            );
            if (listTasks.length === 0) return null;
            return (
              <TaskGroup
                key={list._id}
                title={list.name}
                tasks={listTasks}
                onEdit={handleEditClick}
                onClickTask={setSelectedTask}
              />
            );
          })
        ) : (
          <TaskGroup title="" tasks={filteredTasks} onEdit={handleEditClick} onClickTask={setSelectedTask} />
        )}
      </div>

      {/* Floating Action Button */}
      <div className="no-drag-region fixed bottom-8 right-8 z-40">
        <button
          onClick={() => setIsModalOpen(true)}
          className={`w-14 h-14 bg-apple-blue hover:bg-blue-500 text-white rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(10,132,255,0.4)] transition-transform hover:scale-105 active:scale-95 cursor-pointer
            ${isSystemList ? "opacity-50 cursor-not-allowed hidden" : "opacity-100"}
          `}
          title={isSystemList ? "Select a list to add a task" : "Add new task"}
          disabled={isSystemList}
        >
          <Plus className="w-8 h-8" />
        </button>
      </div>

      <AddTaskModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSubmit={handleAddTask}
        listId={isSystemList ? null : selectedList}
        initialData={editingTask}
      />

      {selectedTask && (
        <TaskDetailPanel 
          task={selectedTask} 
          onClose={() => setSelectedTask(null)} 
          onEdit={(t) => {
            setSelectedTask(null);
            handleEditClick(t);
          }} 
        />
      )}
      
      <ConfirmModal 
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={executeClearCompleted}
        title="Clear Completed Tasks"
        message={`Are you sure you want to permanently delete ${completedCount} completed task(s)? This action cannot be undone.`}
      />
    </div>
  );
}

function TaskGroup({ title, tasks, onEdit, onClickTask }) {
  return (
    <div className="max-w-4xl mx-auto">
      {title && (
        <h2 className="text-xl font-bold text-blue-300 mb-3 ml-2">{title}</h2>
      )}
      <div className="space-y-1 pb-4">
        {tasks.map((task) => (
          <TaskItem key={task._id} task={task} onEdit={() => onEdit(task)} onClick={() => onClickTask(task)} />
        ))}
      </div>
    </div>
  );
}

function TaskItem({ task, onEdit, onClick }) {
  const { toggleTaskComplete, deleteTask } = useReminders();
  const isHighPriority = task.isHighPriority || task.priorityType === "high";

  return (
    <div 
      onClick={onClick}
      className="group flex items-start space-x-4 p-4 rounded-2xl bg-white/2 border border-white/5 hover:bg-white/6 hover:border-white/10 transition-all cursor-pointer relative overflow-hidden"
    >
      <button
        onClick={(e) => { e.stopPropagation(); toggleTaskComplete(task._id, !task.isCompleted); }}
        className={`w-6 h-6 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center focus:outline-none transition-all cursor-pointer z-10
          ${task.isCompleted ? "bg-apple-blue border-apple-blue" : "border-gray-500 hover:border-gray-300"}`}
      >
        {task.isCompleted && <Check className="w-3.5 h-3.5 text-white stroke-3" />}
      </button>
      <div className="flex-1 min-w-0 z-10">
        <div className="flex justify-between items-start">
          <span
            className={`text-lg block truncate transition-all duration-300 ${task.isCompleted ? "text-gray-500 line-through" : "text-gray-100"} ${isHighPriority ? "font-bold" : "font-medium"}`}
          >
            {isHighPriority && (
              <span className="text-apple-orange mr-2">!!</span>
            )}
            {task.title}
          </span>
          <div className="flex gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); onClick(); }}
              className="text-[10px] p-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="text-[10px] p-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); deleteTask(task._id); }}
              className="text-[10px] p-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {/* <button
              onClick={triggerHighPriority}
              className={`text-[10px] px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity
                ${isHighPriority ? "text-apple-red bg-apple-red/10" : "text-gray-400 hover:text-white"}`}
            >
              TEST NOW
            </button>
            <button
              onClick={() => setTimeout(triggerHighPriority, 5000)}
              className={`text-[10px] px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity
                ${isHighPriority ? "text-apple-orange bg-apple-orange/10" : "text-gray-400 hover:text-white"}`}
            >
              TEST IN 5S
            </button> */}
          </div>
        </div>

        {task.notes && (
          <span
            className={`text-sm block truncate mt-1 ${task.isCompleted ? "text-gray-600 line-through" : "text-gray-400"}`}
          >
            {task.notes}
          </span>
        )}

        {(task.date || task.time || task.place) && (
          <div
            className={`flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs ${task.isOverdue && !task.isCompleted ? "text-apple-red" : "text-gray-500"}`}
          >
            {task.date && (
              <span>
                📅 {task.date} {task.time !== "12:00" && task.time}
              </span>
            )}
            {task.place && <span>📍 {task.place}</span>}
            {task.repeatConfig && task.repeatConfig.unit !== "none" && (
              <span>
                🔁 Every {task.repeatConfig.interval} {task.repeatConfig.unit}
              </span>
            )}
            {task.earlyAlert && task.earlyAlert.type !== "none" && (
              <span>
                ⏰ Alert:{" "}
                {task.earlyAlert.type === "custom"
                  ? task.earlyAlert.customDateTime
                  : task.earlyAlert.type}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
