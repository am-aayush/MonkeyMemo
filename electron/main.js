const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  Tray,
  Menu,
  nativeImage,
} = require("electron");
const path = require("path");
const {
  connectDB,
  countLists,
  createList,
  getLists,
  deleteList,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getDbStatus,
} = require("./db");

// Suppress GPU disk cache errors on Windows
app.commandLine.appendSwitch("disable-gpu-disk-cache");
app.commandLine.appendSwitch("disable-gpu-shader-disk-cache");

let mainWindow;
let alertWindow;
let tray = null;
let isQuiting = false;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    frame: false,
    titleBarStyle: "hidden",
    show: false, // Don't show until ready to prevent white screen flash
    backgroundColor: "#000000", // Match our dark theme
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false, // Keep running timers when minimized
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Hide the window instead of closing it when the user clicks 'X'
  mainWindow.on("close", (event) => {
    if (!isQuiting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createAlertWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height, x, y } = primaryDisplay.bounds;

  alertWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    alertWindow.loadURL(`${process.env.VITE_DEV_SERVER_URL}?alert=true`);
  } else {
    alertWindow.loadURL(
      `file://${path.join(__dirname, "../dist/index.html")}?alert=true`,
    );
  }

  // Default to ignoring mouse events so user can work, but forward them to allow hovering
  alertWindow.setIgnoreMouseEvents(true, { forward: true });
}

app.whenReady().then(async () => {
  await connectDB();

  // Seed General list if no lists exist
  const listCount = await countLists();
  if (listCount === 0) {
    await createList({
      name: "General",
      icon: "Bell",
      color: "text-apple-blue",
    });
    console.log("Created default General list");
  }

  createMainWindow();
  createAlertWindow();

  // Setup System Tray
  const iconPath = process.env.VITE_DEV_SERVER_URL
    ? path.join(__dirname, "../public/logo.png")
    : path.join(__dirname, "../dist/logo.png");

  let trayIcon = nativeImage.createFromPath(iconPath);
  trayIcon = trayIcon.resize({ width: 16, height: 16 });

  tray = new Tray(trayIcon);
  tray.setToolTip("Apple Reminders");

  const contextMenu = Menu.buildFromTemplate([
    { label: "Show App", click: () => mainWindow.show() },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        isQuiting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on("click", () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
      }
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
      createAlertWindow();
    } else if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  });
});

app.on("window-all-closed", () => {
  // Do nothing. We want the app to stay alive in the system tray.
  // When the user clicks "Quit" from the tray, isQuiting becomes true and app.quit() is called.
});

// Window Controls IPC
ipcMain.on("window-minimize", () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on("window-maximize", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on("window-close", () => {
  if (mainWindow) mainWindow.close(); // Triggers the close event which hides it
});

// Alerts IPC
ipcMain.on("trigger-high-priority-alert", (event, taskDetails) => {
  if (alertWindow) {
    alertWindow.webContents.send("show-alert-animation", taskDetails);

    // Force the window to show on top of everything, even if the main app is minimized
    alertWindow.setAlwaysOnTop(true, "screen-saver");
    alertWindow.show();
    alertWindow.focus();
  }
});

ipcMain.on("dismiss-alert", () => {
  if (alertWindow) {
    alertWindow.hide();
    alertWindow.setIgnoreMouseEvents(true, { forward: true });
  }
});

ipcMain.on("set-ignore-mouse-events", (event, ignore, options) => {
  if (alertWindow) alertWindow.setIgnoreMouseEvents(ignore, options);
});

// Database IPC
ipcMain.handle("get-db-status", async () => {
  return await getDbStatus();
});

ipcMain.handle("get-db-preference", async () => {
  const { getDbPreference } = require("./db");
  return getDbPreference();
});

ipcMain.handle("verify-mongo-uri", async (event, uri) => {
  const { verifyMongoUri } = require("./db");
  return await verifyMongoUri(uri);
});

ipcMain.handle("switch-db", async (event, config) => {
  const { setDbPreference } = require("./db");
  setDbPreference(config);
  app.relaunch();
  app.exit(0);
});

ipcMain.handle("get-lists", async () => {
  try {
    return await getLists();
  } catch (error) {
    console.error(error);
    return [];
  }
});

ipcMain.handle("create-list", async (event, listData) => {
  try {
    return await createList(listData);
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle("get-tasks", async () => {
  try {
    return await getTasks();
  } catch (error) {
    console.error(error);
    return [];
  }
});

ipcMain.handle("create-task", async (event, taskData) => {
  try {
    return await createTask(taskData);
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle("update-task", async (event, taskId, updates) => {
  try {
    const updatedTask = await updateTask(taskId, updates);
    // Broadcast to all windows
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send("task-updated", updatedTask);
    });
    return updatedTask;
  } catch (error) {
    console.error(error);
    return null;
  }
});

ipcMain.handle("delete-task", async (event, taskId) => {
  try {
    return await deleteTask(taskId);
  } catch (error) {
    console.error(error);
    return false;
  }
});

ipcMain.handle("delete-list", async (event, listId) => {
  try {
    return await deleteList(listId);
  } catch (error) {
    console.error(error);
    return false;
  }
});
