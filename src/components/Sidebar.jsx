import React, { useState } from "react";
import {
  Search,
  Clock,
  Calendar,
  Inbox,
  Flag,
  Bell,
  ShoppingBag,
  Banknote,
  Heart,
  Plus,
  Settings
} from "lucide-react";
import { useReminders } from "../context/RemindersContext";
import logoUrl from "../assets/logo.png";
import SettingsModal from "./SettingsModal";

const iconMap = {
  Bell: (
    <Bell className="text-apple-orange h-5 w-5 bg-white rounded-full p-0.5" />
  ),
  ShoppingBag: (
    <ShoppingBag className="text-pink-500 h-5 w-5 bg-white rounded-full p-0.5" />
  ),
  Banknote: (
    <Banknote className="text-green-500 h-5 w-5 bg-white rounded-full p-0.5" />
  ),
  Heart: <Heart className="text-red-500 h-5 w-5 bg-white rounded-full p-0.5" />,
};

export default function Sidebar() {
  const {
    lists,
    tasks,
    selectedList,
    setSelectedList,
    addList,
    generateRandomTasks,
    searchQuery,
    setSearchQuery,
  } = useReminders();

  const [isAddingList, setIsAddingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleAddListSubmit = (e) => {
    if (e.key === "Enter") {
      if (newListName.trim()) {
        addList(newListName.trim());
      }
      setIsAddingList(false);
      setNewListName("");
    } else if (e.key === "Escape") {
      setIsAddingList(false);
      setNewListName("");
    }
  };

  const getTaskCountForList = (listId) =>
    tasks.filter((t) => t.listId && t.listId._id === listId && !t.isCompleted)
      .length;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const currentDate = `${year}-${month}-${day}`;

  const allCount = tasks.filter((t) => !t.isCompleted).length;
  const flaggedCount = tasks.filter(
    (t) => (t.isHighPriority || t.priorityType === "high") && !t.isCompleted,
  ).length;
  const scheduledCount = tasks.filter((t) => t.date && !t.isCompleted).length;
  const todayCount = tasks.filter(
    (t) => t.date === currentDate && !t.isCompleted,
  ).length;

  return (
    <div
      className="w-72 h-full
flex flex-col
pt-2 px-3
bg-black/70
backdrop-blur-3xl
backdrop-saturate-150
border-r border-white/10
shadow-xl
relative
overflow-hidden"
    >
      {/* Background blobs */}
      <div className="absolute z-[-1] -top-32 -left-24 h-96 w-96 rounded-full bg-purple-500/20 blur-3xl" />
      <div className="absolute z-[-1] bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="absolute z-[-1] top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/10 blur-3xl" />
      {/* Logo */}
      <div className="no-drag-region flex items-center justify-center gap-2 mb-2 px-1">
        <img
          src={logoUrl}
          alt="Logo"
          className="w-50/100 object-contain drop-shadow-md rounded-[20%]"
        />
      </div>

      {/* Search Bar */}
      <div className="no-drag-region mb-4">
        <div className="relative">
          <Search className="absolute left-2 top-1.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search"
            value={searchQuery || ""}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1c1c1e] text-white rounded-md pl-8 pr-7 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-apple-blue placeholder-gray-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1.5 h-4 w-4 text-gray-400 hover:text-white rounded-full bg-gray-700/50 flex items-center justify-center text-[10px]"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Grid widgets */}
      <div className="no-drag-region grid grid-cols-2 gap-3 mb-4">
        <Widget
          icon={<Clock className="text-apple-blue h-6 w-6" />}
          count={todayCount}
          label="Today"
          active={selectedList === "Today"}
          onClick={() => setSelectedList("Today")}
        />
        <Widget
          icon={<Calendar className="text-apple-red h-6 w-6" />}
          count={scheduledCount}
          label="Scheduled"
          active={selectedList === "Scheduled"}
          onClick={() => setSelectedList("Scheduled")}
        />
        <Widget
          icon={<Inbox className="text-gray-300 h-6 w-6" />}
          count={allCount}
          label="All"
          active={selectedList === "All"}
          onClick={() => setSelectedList("All")}
        />
        <Widget
          icon={<Flag className="text-apple-orange h-6 w-6" />}
          count={flaggedCount}
          label="Flagged"
          active={selectedList === "Flagged"}
          onClick={() => setSelectedList("Flagged")}
        />
      </div>

      {/* My Lists */}
      <div className="no-drag-region flex-1 overflow-y-auto">
        <h3 className="text-xs font-semibold text-gray-400 mb-2 px-2">
          My Lists
        </h3>
        <div className="space-y-0.5">
          {lists.map((list) => (
            <ListItem
              key={list._id}
              icon={iconMap[list.icon] || iconMap["Bell"]}
              name={list.name}
              count={getTaskCountForList(list._id)}
              active={selectedList === list._id}
              onClick={() => setSelectedList(list._id)}
            />
          ))}
        </div>

        {/* Test Tools
        <div className="px-2 mt-4">
          <button 
            onClick={() => window.api && generateRandomTasks()} 
            className="w-full flex items-center justify-center gap-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 px-3 py-2 rounded-lg text-xs font-medium transition-colors"
          >
            <span>🎲 Generate Random Tasks</span>
          </button>
        </div> */}
      </div>

      {/* Add List Bottom Button */}
      {isAddingList ? (
        <div className="no-drag-region mt-auto py-3 px-2 flex items-center">
          <Plus className="h-4 w-4 mr-2 text-apple-blue" />
          <input
            autoFocus
            type="text"
            placeholder="List Name (Press Enter)"
            className="bg-transparent outline-none flex-1 text-sm text-white placeholder-gray-500"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            onKeyDown={handleAddListSubmit}
            onBlur={() => {
              setIsAddingList(false);
              setNewListName("");
            }}
          />
        </div>
      ) : (
        <div className="mt-auto pb-4 pt-4 px-2 no-drag-region flex items-center justify-between">
          <button
            onClick={() => setIsAddingList(true)}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <div className="bg-gray-700/50 p-1 rounded-full">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Add List</span>
          </button>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center justify-center p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-md transition-colors"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

function Widget({ icon, count, label, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`p-3 rounded-xl flex flex-col justify-between cursor-pointer ${active ? "bg-apple-border" : "bg-[#404040] hover:bg-[#4a4a4a]"}`}
    >
      <div className="flex justify-between items-start mb-2">
        <div className="bg-white/10 rounded-full p-1">{icon}</div>
        <span className="text-2xl font-bold text-white">{count}</span>
      </div>
      <span className="text-sm text-gray-400 font-medium">{label}</span>
    </div>
  );
}

function ListItem({ icon, name, count, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`flex justify-between items-center px-2 py-1.5 rounded-lg cursor-pointer ${active ? "bg-apple-blue text-white" : "hover:bg-white/10"}`}
    >
      <div className="flex items-center space-x-3">
        {icon}
        <span
          className={`text-sm ${active ? "text-white font-medium" : "text-gray-200"}`}
        >
          {name}
        </span>
      </div>
      <span className={`text-sm ${active ? "text-blue-100" : "text-gray-500"}`}>
        {count}
      </span>
    </div>
  );
}
