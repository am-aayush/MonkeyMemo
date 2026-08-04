const mongoose = require('mongoose');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { app } = require('electron');
const crypto = require('crypto');
const fs = require('fs');

let dbType = 'none'; // 'mongodb' or 'sqlite'
let sqliteDb = null;
let isMongoAvailable = false;
let customMongoUri = '';
let connectionFellBackToSqlite = false;

const configPath = path.join(app.getPath('userData'), 'db-config.json');

function getDbPreference() {
  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(data);
      return { 
        dbType: config.dbType || 'auto', 
        mongoUri: config.mongoUri || '' 
      };
    }
  } catch (e) {
    console.error('Error reading db-config:', e);
  }
  return { dbType: 'auto', mongoUri: '' };
}

function setDbPreference(config) {
  try {
    // If we only pass dbType (string), handle backwards compatibility
    if (typeof config === 'string') {
      config = { dbType: config, mongoUri: getDbPreference().mongoUri };
    }
    fs.writeFileSync(configPath, JSON.stringify(config));
  } catch (e) {
    console.error('Error writing db-config:', e);
  }
}

// Mongoose Schemas
const ListSchema = new mongoose.Schema({
  name: { type: String, required: true },
  icon: { type: String, default: 'Bell' },
  color: { type: String, default: 'text-apple-blue' },
});

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  notes: { type: String, default: '' },
  date: { type: String, default: '' },
  time: { type: String, required: true, default: '12:00' },
  isCompleted: { type: Boolean, default: false },
  hasAlerted: { type: Boolean, default: false },
  hasEarlyAlerted: { type: Boolean, default: false },
  priorityType: { type: String, enum: ['normal', 'high'], default: 'normal' },
  listId: { type: mongoose.Schema.Types.ObjectId, ref: 'List', default: null },
  place: { type: String, default: '' },
  earlyAlert: { 
    type: { type: String, enum: ['none', '10m', '20m', 'custom'], default: 'none' },
    customDateTime: { type: String, default: '' }
  },
  repeatConfig: {
    interval: { type: Number, default: 1 },
    unit: { type: String, enum: ['none', 'seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years'], default: 'none' }
  }
}, { timestamps: true });

const MongoList = mongoose.model('List', ListSchema);
const MongoTask = mongoose.model('Task', TaskSchema);

async function verifyMongoUri(uri) {
  try {
    const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 3000 }).asPromise();
    await conn.close();
    return true;
  } catch (e) {
    console.error('Mongo URI verification failed:', e);
    return false;
  }
}

// Connection logic
async function connectDB() {
  const pref = getDbPreference();
  const uriToUse = pref.mongoUri || 'mongodb://127.0.0.1:27017/monkey-memo';
  
  // Check if Mongo is available quickly
  try {
    const conn = await mongoose.createConnection(uriToUse, { serverSelectionTimeoutMS: 2000 }).asPromise();
    isMongoAvailable = true;
    await conn.close();
  } catch (e) {
    isMongoAvailable = false;
  }

  if (pref.dbType === 'sqlite' || (!isMongoAvailable && pref.dbType === 'auto')) {
    dbType = 'sqlite';
    await initSqlite();
    return;
  }

  try {
    await mongoose.connect(uriToUse, {
      serverSelectionTimeoutMS: 3000
    });
    console.log('MongoDB Connected successfully to', pref.mongoUri ? 'custom URI' : 'local URI');
    dbType = 'mongodb';
    isMongoAvailable = true;
  } catch (error) {
    console.log('MongoDB connection failed. Falling back to SQLite...');
    dbType = 'sqlite';
    isMongoAvailable = false;
    connectionFellBackToSqlite = pref.mongoUri ? true : false; // Only flag if user explicitly expected their custom URI to work
    if (pref.dbType === 'mongodb') {
      // User explicitly set MongoDB, but it failed. Flag it.
      connectionFellBackToSqlite = true;
    }
    await initSqlite();
  }
}

function initSqlite() {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(app.getPath('userData'), 'local-db.sqlite');
    sqliteDb = new sqlite3.Database(dbPath, (err) => {
      if (err) return reject(err);
      
      sqliteDb.serialize(() => {
        sqliteDb.run(`CREATE TABLE IF NOT EXISTS lists (
          _id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          icon TEXT DEFAULT 'Bell',
          color TEXT DEFAULT 'text-apple-blue'
        )`);

        sqliteDb.run(`CREATE TABLE IF NOT EXISTS tasks (
          _id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          notes TEXT DEFAULT '',
          date TEXT DEFAULT '',
          time TEXT DEFAULT '12:00',
          isCompleted INTEGER DEFAULT 0,
          hasAlerted INTEGER DEFAULT 0,
          hasEarlyAlerted INTEGER DEFAULT 0,
          priorityType TEXT DEFAULT 'normal',
          listId TEXT,
          place TEXT DEFAULT '',
          earlyAlertType TEXT DEFAULT 'none',
          earlyAlertCustomDateTime TEXT DEFAULT '',
          repeatInterval INTEGER DEFAULT 1,
          repeatUnit TEXT DEFAULT 'none'
        )`);
        
        console.log('SQLite database initialized at', dbPath);
        resolve();
      });
    });
  });
}

// Unified API
async function getDbStatus() {
  return { 
    active: dbType, 
    mongoAvailable: isMongoAvailable,
    connectionFellBackToSqlite: connectionFellBackToSqlite 
  };
}

// Lists
async function countLists() {
  if (dbType === 'mongodb') {
    return await MongoList.countDocuments();
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.get("SELECT COUNT(*) as count FROM lists", (err, row) => {
        if (err) return reject(err);
        resolve(row.count);
      });
    });
  }
}

async function getLists() {
  if (dbType === 'mongodb') {
    const lists = await MongoList.find().lean();
    return JSON.parse(JSON.stringify(lists));
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.all("SELECT * FROM lists", (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
  }
}

async function createList(data) {
  if (dbType === 'mongodb') {
    const list = new MongoList(data);
    await list.save();
    return JSON.parse(JSON.stringify(list));
  } else {
    const _id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      sqliteDb.run(
        "INSERT INTO lists (_id, name, icon, color) VALUES (?, ?, ?, ?)",
        [_id, data.name, data.icon || 'Bell', data.color || 'text-apple-blue'],
        function(err) {
          if (err) return reject(err);
          resolve({ _id, name: data.name, icon: data.icon || 'Bell', color: data.color || 'text-apple-blue' });
        }
      );
    });
  }
}

async function deleteList(id) {
  if (dbType === 'mongodb') {
    await MongoList.findByIdAndDelete(id);
    await MongoTask.deleteMany({ listId: id });
    return true;
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.run("DELETE FROM lists WHERE _id = ?", [id], (err) => {
        if (err) return reject(err);
        sqliteDb.run("DELETE FROM tasks WHERE listId = ?", [id], (err2) => {
          if (err2) return reject(err2);
          resolve(true);
        });
      });
    });
  }
}

// Tasks
function mapSqliteTask(row) {
  return {
    _id: row._id,
    title: row.title,
    notes: row.notes,
    date: row.date,
    time: row.time,
    isCompleted: !!row.isCompleted,
    hasAlerted: !!row.hasAlerted,
    hasEarlyAlerted: !!row.hasEarlyAlerted,
    priorityType: row.priorityType,
    listId: row.listId, // Notice: SQLite returns just the ID, but UI expects populated object. Handled below.
    place: row.place,
    earlyAlert: {
      type: row.earlyAlertType,
      customDateTime: row.earlyAlertCustomDateTime
    },
    repeatConfig: {
      interval: row.repeatInterval,
      unit: row.repeatUnit
    }
  };
}

async function getTasks() {
  if (dbType === 'mongodb') {
    const tasks = await MongoTask.find().populate("listId").lean();
    return JSON.parse(JSON.stringify(tasks));
  } else {
    // We need to populate listId manually for SQLite
    const lists = await getLists();
    const listMap = {};
    lists.forEach(l => listMap[l._id] = l);

    return new Promise((resolve, reject) => {
      sqliteDb.all("SELECT * FROM tasks", (err, rows) => {
        if (err) return reject(err);
        const mapped = rows.map(row => {
          const task = mapSqliteTask(row);
          if (task.listId && listMap[task.listId]) {
            task.listId = listMap[task.listId]; // Populated
          }
          return task;
        });
        resolve(mapped);
      });
    });
  }
}

async function getTaskById(id) {
  if (dbType === 'mongodb') {
    const task = await MongoTask.findById(id).populate("listId").lean();
    return JSON.parse(JSON.stringify(task));
  } else {
    const lists = await getLists();
    const listMap = {};
    lists.forEach(l => listMap[l._id] = l);

    return new Promise((resolve, reject) => {
      sqliteDb.get("SELECT * FROM tasks WHERE _id = ?", [id], (err, row) => {
        if (err) return reject(err);
        if (!row) return resolve(null);
        const task = mapSqliteTask(row);
        if (task.listId && listMap[task.listId]) {
          task.listId = listMap[task.listId];
        }
        resolve(task);
      });
    });
  }
}

async function createTask(data) {
  if (dbType === 'mongodb') {
    const task = new MongoTask(data);
    await task.save();
    return await getTaskById(task._id);
  } else {
    const _id = crypto.randomUUID();
    
    // Extract nested fields
    const earlyAlertType = data.earlyAlert?.type || 'none';
    const earlyAlertCustomDateTime = data.earlyAlert?.customDateTime || '';
    const repeatInterval = data.repeatConfig?.interval || 1;
    const repeatUnit = data.repeatConfig?.unit || 'none';
    
    let listIdToStore = data.listId;
    if (typeof data.listId === 'object' && data.listId) listIdToStore = data.listId._id;
    if (listIdToStore === 'All' || listIdToStore === 'Today' || listIdToStore === 'Scheduled' || listIdToStore === 'Flagged') {
      listIdToStore = null;
    }

    return new Promise((resolve, reject) => {
      sqliteDb.run(
        `INSERT INTO tasks (
          _id, title, notes, date, time, isCompleted, hasAlerted, hasEarlyAlerted,
          priorityType, listId, place, earlyAlertType, earlyAlertCustomDateTime,
          repeatInterval, repeatUnit
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          _id, data.title, data.notes || '', data.date || '', data.time || '12:00',
          data.isCompleted ? 1 : 0, data.hasAlerted ? 1 : 0, data.hasEarlyAlerted ? 1 : 0,
          data.priorityType || 'normal', listIdToStore || null, data.place || '',
          earlyAlertType, earlyAlertCustomDateTime, repeatInterval, repeatUnit
        ],
        async function(err) {
          if (err) return reject(err);
          const task = await getTaskById(_id);
          resolve(task);
        }
      );
    });
  }
}

async function updateTask(id, updates) {
  if (dbType === 'mongodb') {
    // Nested objects in Mongoose updates can be tricky, handle them securely by doing set
    const updateObj = { ...updates };
    const task = await MongoTask.findByIdAndUpdate(id, updateObj, { returnDocument: "after" }).populate("listId").lean();
    return JSON.parse(JSON.stringify(task));
  } else {
    return new Promise(async (resolve, reject) => {
      // Build dynamic SQL query for updates
      let query = "UPDATE tasks SET ";
      let params = [];
      let sets = [];

      const fieldMap = {
        title: 'title', notes: 'notes', date: 'date', time: 'time',
        isCompleted: 'isCompleted', hasAlerted: 'hasAlerted', hasEarlyAlerted: 'hasEarlyAlerted',
        priorityType: 'priorityType', listId: 'listId', place: 'place'
      };

      for (const [key, value] of Object.entries(updates)) {
        if (fieldMap[key]) {
          sets.push(`${fieldMap[key]} = ?`);
          
          if (key === 'listId') {
            params.push(typeof value === 'object' && value ? value._id : value);
          } else {
            params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
          }
        } else if (key === 'earlyAlert') {
          if (value.type !== undefined) { sets.push('earlyAlertType = ?'); params.push(value.type); }
          if (value.customDateTime !== undefined) { sets.push('earlyAlertCustomDateTime = ?'); params.push(value.customDateTime); }
        } else if (key === 'repeatConfig') {
          if (value.interval !== undefined) { sets.push('repeatInterval = ?'); params.push(value.interval); }
          if (value.unit !== undefined) { sets.push('repeatUnit = ?'); params.push(value.unit); }
        } else if (key === 'repeatConfig.unit') {
          sets.push('repeatUnit = ?'); params.push(value);
        }
      }

      if (sets.length === 0) return resolve(await getTaskById(id));

      query += sets.join(", ") + " WHERE _id = ?";
      params.push(id);

      sqliteDb.run(query, params, async function(err) {
        if (err) return reject(err);
        resolve(await getTaskById(id));
      });
    });
  }
}

async function deleteTask(id) {
  if (dbType === 'mongodb') {
    await MongoTask.findByIdAndDelete(id);
    return true;
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.run("DELETE FROM tasks WHERE _id = ?", [id], (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    });
  }
}

module.exports = { 
  connectDB, 
  getDbStatus,
  countLists,
  getLists,
  createList,
  deleteList,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  setDbPreference,
  getDbPreference,
  verifyMongoUri
};
