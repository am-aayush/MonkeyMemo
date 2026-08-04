const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  // Alert IPC
  triggerHighPriorityAlert: (taskDetails) =>
    ipcRenderer.send("trigger-high-priority-alert", taskDetails),
  onShowAlertAnimation: (callback) => {
    const subscription = (_event, value) => callback(value);
    ipcRenderer.on("show-alert-animation", subscription);
    return () => ipcRenderer.removeListener("show-alert-animation", subscription);
  },
  dismissAlert: () => ipcRenderer.send("dismiss-alert"),
  setIgnoreMouseEvents: (ignore, options) =>
    ipcRenderer.send("set-ignore-mouse-events", ignore, options),
  onTaskUpdated: (callback) => {
    const subscription = (_event, task) => callback(task);
    ipcRenderer.on("task-updated", subscription);
    return () => ipcRenderer.removeListener("task-updated", subscription);
  },

  // Window Controls
  minimizeWindow: () => ipcRenderer.send("window-minimize"),
  maximizeWindow: () => ipcRenderer.send("window-maximize"),
  closeWindow: () => ipcRenderer.send("window-close"),

  // Database IPC
  getDbStatus: () => ipcRenderer.invoke("get-db-status"),
  getDbPreference: () => ipcRenderer.invoke("get-db-preference"),
  verifyMongoUri: (uri) => ipcRenderer.invoke("verify-mongo-uri", uri),
  switchDb: (config) => ipcRenderer.invoke("switch-db", config),
  getLists: () => ipcRenderer.invoke("get-lists"),
  createList: (listData) => ipcRenderer.invoke("create-list", listData),
  getTasks: () => ipcRenderer.invoke("get-tasks"),
  createTask: (taskData) => ipcRenderer.invoke("create-task", taskData),
  updateTask: (taskId, updates) =>
    ipcRenderer.invoke("update-task", taskId, updates),
  deleteTask: (taskId) => ipcRenderer.invoke("delete-task", taskId),
  deleteList: (listId) => ipcRenderer.invoke("delete-list", listId),
});
