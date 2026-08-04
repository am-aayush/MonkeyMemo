# 🚀 Monkey Memo

**Monkey Memo** is a beautifully designed, premium desktop reminders and task management application built using **Electron**, **React**, and **Vite**. Inspired by macOS Reminders but customized with a rich, glassmorphic dark theme, Monkey Memo offers a highly responsive layout, custom desktop notifications, and a hybrid database backup mechanism.

---

## ✨ Features

- 🖥️ **macOS-Style Native Experience**: Uses a frameless window layout featuring custom traffic-light titlebar window controls, positioned on the right and fully integrated.
- 🎨 **Premium Aesthetics**: Dark theme featuring dynamic background blobs, glassmorphic card overlays, custom scrollbars, and smooth CSS transitions.
- 📂 **Task Detail Slide-over Panel**: An interactive right-side drawer that slides in on task selection, displaying a clean breakdown of Notes, Due Dates, Alerts, Priorities, and Repeat rules.
- 💾 **Dual-Engine Database Strategy**:
  - **MongoDB**: Automatically attempts connection to MongoDB (either local or custom cloud URI).
  - **SQLite Fallback**: Automatically instantiates a local SQLite database if MongoDB is unavailable, with zero configuration required from the user.
- ⚙️ **Database Customization & Testing**:
  - A settings dashboard in the sidebar footer allows users to switch between SQLite and MongoDB.
  - Custom cloud MongoDB URIs can be configured, tested for connectivity live, and saved.
- 🔔 **Custom Alerts & Early Reminders**:
  - Supports standard desktop notifications.
  - Interactive full-screen high-priority alert cards featuring pause triggers, custom alarm text, and system sounds.
  - Allows early alerts (e.g. 10 or 20 minutes before a task's due date).
- 📥 **System Tray Minimize**: Automatically hides to the Windows system tray on window close to continue tracking task schedules in the background.

---

## 🛠️ Built With

- **Frontend**: React (v19) + Vite (v8) + Tailwind CSS (v4)
- **Backend / Desktop Frame**: Electron (v43)
- **Icons**: Lucide React
- **Databases**: Mongoose (MongoDB client) + SQLite3 (Native driver)
- **Packager**: Electron Builder

---
---
## Screenshots
<img src="./public/Screenshots/image.png" alt="Screenshot 1" width="600" />

---


## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone  https://github.com/am-aayush/MonkeyMemo.git
   cd MonkeyMemo
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running Locally

To launch the Vite development server and Electron in concurrent development mode:

```bash
npm run dev
```

### Packaging for Production

To compile the React production bundles and package the Electron application into a standard Windows installer (`.exe`):

```bash
npm run dist
```

After compilation, the setup installer will be saved in the `release/` directory.

---

## 📁 Project Structure

```text
├── electron/
│   ├── main.js        # Main Electron process (lifecycle, IPC, Tray, Windows)
│   ├── preload.js     # Secure preload bridge exposing Node/IPC APIs to React
│   └── db.js          # Hybrid DB connector, schemas, and query controllers (Mongoose & SQLite)
├── src/
│   ├── assets/        # Media assets & application logo
│   ├── components/    # Reusable React components (Settings, Modals, Detail Panel, etc.)
│   ├── context/       # React Context (RemindersContext manages global task state & schedulers)
│   ├── App.jsx        # Root application frame
│   └── main.jsx       # React entry mountpoint
├── package.json       # Dependencies, build scripts & electron-builder packaging configurations
└── vite.config.mjs    # Vite configuration specifying relative path output for Electron
```

---

## 🔒 License

Distributed under the MIT License. See `LICENSE` for more information.

### 🤝 Contributing
Made with ❤️ by Aayush Maurya