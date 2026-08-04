import React, { createContext, useContext, useState, useEffect } from 'react';

const RemindersContext = createContext();

export const useReminders = () => useContext(RemindersContext);

// Helper to calculate the next occurrence
const calculateNextDateTime = (dateStr, timeStr, repeatConfig) => {
  if (!dateStr || !timeStr || !repeatConfig || repeatConfig.unit === 'none') {
    return { date: dateStr, time: timeStr };
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  let d = new Date(year, month - 1, day, hours, minutes);
  const interval = Number(repeatConfig.interval) || 1;
  const now = new Date();

  // Keep advancing until the date is in the future
  while (d <= now) {
    switch (repeatConfig.unit) {
      case 'seconds': d.setSeconds(d.getSeconds() + interval); break;
      case 'minutes': d.setMinutes(d.getMinutes() + interval); break;
      case 'hours': d.setHours(d.getHours() + interval); break;
      case 'days': d.setDate(d.getDate() + interval); break;
      case 'weeks': d.setDate(d.getDate() + interval * 7); break;
      case 'months': d.setMonth(d.getMonth() + interval); break;
      case 'years': d.setFullYear(d.getFullYear() + interval); break;
    }
  }

  const nextYear = d.getFullYear();
  const nextMonth = String(d.getMonth() + 1).padStart(2, '0');
  const nextDay = String(d.getDate()).padStart(2, '0');
  const nextHours = String(d.getHours()).padStart(2, '0');
  const nextMinutes = String(d.getMinutes()).padStart(2, '0');

  return {
    date: `${nextYear}-${nextMonth}-${nextDay}`,
    time: `${nextHours}:${nextMinutes}`
  };
};

export const RemindersProvider = ({ children }) => {
  const [lists, setLists] = useState([]);
  const [tasks, setTasks] = useState([]);
  
  // selectedList can be a system filter like 'All', 'Today', 'Scheduled', 'Flagged' or a specific list._id
  const [selectedList, setSelectedList] = useState('All'); 
  
  const fetchData = async () => {
    if (window.api) {
      const dbLists = await window.api.getLists();
      const dbTasks = await window.api.getTasks();
      setLists(dbLists);
      setTasks(dbTasks);
      
      // Select General list by default if currently 'All'
      setSelectedList(current => {
        if (current === 'All' && dbLists.length > 0) {
          const general = dbLists.find(l => l.name === 'General');
          return general ? general._id : dbLists[0]._id;
        }
        return current;
      });
    }
  };

  useEffect(() => {
    fetchData();

    let unsubscribe;
    // Listen for live updates from other windows (e.g., AlertOverlay)
    if (window.api && window.api.onTaskUpdated) {
      unsubscribe = window.api.onTaskUpdated((updatedTask) => {
        setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const addList = async (name) => {
    if (window.api && name.trim()) {
      const newList = await window.api.createList({ name });
      if (newList) {
        setLists([...lists, newList]);
      }
    }
  };

  const addTask = async (taskData) => {
    if (window.api) {
      const newTask = await window.api.createTask(taskData);
      if (newTask) {
        setTasks([...tasks, newTask]);
      }
    }
  };

  const toggleTaskComplete = async (taskId, isCompleted) => {
    if (window.api) {
      // Optimistic update for UI responsiveness
      setTasks(tasks.map(t => t._id === taskId ? { ...t, isCompleted } : t));
      const updated = await window.api.updateTask(taskId, { isCompleted });
      if (!updated) {
        fetchData(); // rollback on error
      }
    }
  };

  // Background Scheduler to check for due tasks
  useEffect(() => {
    if (tasks.length === 0) return;

    const checkTasks = () => {
      const now = new Date();
      // Ensure local timezone formatting for YYYY-MM-DD
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const currentDate = `${year}-${month}-${day}`;
      
      const currentHours = String(now.getHours()).padStart(2, '0');
      const currentMinutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${currentHours}:${currentMinutes}`;

      tasks.forEach(task => {
        if (task.isCompleted || !task.date || !task.time) return;

        // Safely parse task local time
        const [y, m, d] = task.date.split('-').map(Number);
        const [h, min] = task.time.split(':').map(Number);
        const taskDateTime = new Date(y, m - 1, d, h, min);

        const isHighPriority = task.isHighPriority || task.priorityType === 'high';

        // Check Early Alert
        if (task.earlyAlert && task.earlyAlert.type !== 'none' && !task.hasEarlyAlerted) {
          let earlyAlertDateTime = null;
          if (task.earlyAlert.type === '10m') {
            earlyAlertDateTime = new Date(taskDateTime.getTime() - 10 * 60000);
          } else if (task.earlyAlert.type === '20m') {
            earlyAlertDateTime = new Date(taskDateTime.getTime() - 20 * 60000);
          } else if (task.earlyAlert.type === 'custom' && task.earlyAlert.customDateTime) {
            earlyAlertDateTime = new Date(task.earlyAlert.customDateTime);
          }

          if (earlyAlertDateTime && now >= earlyAlertDateTime && now < taskDateTime) {
            if (isHighPriority) {
              if (window.api && window.api.triggerHighPriorityAlert) {
                window.api.triggerHighPriorityAlert({ 
                  _id: task._id, 
                  title: `(Early) ${task.title}`, 
                  notes: task.notes,
                  isEarlyAlert: true
                });
              }
            } else {
              const notif = new Notification("Early Reminder", {
                body: task.title + (task.notes ? `\n${task.notes}` : '')
              });
              // Early alerts are one-time, no need for complex pause logic
            }

            if (window.api && window.api.updateTask) {
              setTasks(prev => prev.map(t => t._id === task._id ? { ...t, hasEarlyAlerted: true } : t));
              window.api.updateTask(task._id, { hasEarlyAlerted: true });
            }
          }
        }

        // Check Main Alert
        if (!task.hasAlerted && now >= taskDateTime) {
          
          if (isHighPriority) {
             if (window.api && window.api.triggerHighPriorityAlert) {
               window.api.triggerHighPriorityAlert({ 
                 _id: task._id, 
                 title: task.title, 
                 notes: task.notes,
                 isEarlyAlert: false
               });
             }
          } else {
             // Normal priority: HTML5 System Notification
             const notif = new Notification("Reminder", {
               body: task.title + (task.notes ? `\n${task.notes}` : '')
             });
             notif.onclick = () => {
               // When clicked, disable the repeat schedule
               if (window.api && window.api.updateTask) {
                 const updates = { 'repeatConfig.unit': 'none', hasAlerted: true };
                 setTasks(prev => prev.map(t => t._id === task._id ? { ...t, hasAlerted: true, repeatConfig: { ...t.repeatConfig, unit: 'none' } } : t));
                 window.api.updateTask(task._id, updates);
               }
             };
          }

          if (window.api && window.api.updateTask) {
             // Handle Rescheduling if repeating
             if (task.repeatConfig && task.repeatConfig.unit !== 'none') {
               const nextDT = calculateNextDateTime(task.date, task.time, task.repeatConfig);
               setTasks(prev => prev.map(t => t._id === task._id ? { ...t, hasAlerted: false, hasEarlyAlerted: false, date: nextDT.date, time: nextDT.time } : t));
               window.api.updateTask(task._id, { hasAlerted: false, hasEarlyAlerted: false, date: nextDT.date, time: nextDT.time });
             } else {
               // Mark as alerted to prevent duplicate firing
               setTasks(prev => prev.map(t => t._id === task._id ? { ...t, hasAlerted: true } : t));
               window.api.updateTask(task._id, { hasAlerted: true });
             }
          }
        }
      });
    };

    // Run once shortly after mount to ensure background window is fully loaded
    const timeoutId = setTimeout(checkTasks, 2000);
    // Then run every 10 seconds
    const intervalId = setInterval(checkTasks, 10000);
    
    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [tasks]);

  const editTask = async (taskId, updates) => {
    if (window.api) {
      setTasks(tasks.map(t => t._id === taskId ? { ...t, ...updates } : t));
      const updated = await window.api.updateTask(taskId, updates);
      if (!updated) fetchData();
    }
  };

  const deleteTask = async (taskId) => {
    if (window.api) {
      setTasks(tasks.filter(t => t._id !== taskId));
      const success = await window.api.deleteTask(taskId);
      if (!success) fetchData();
    }
  };

  const deleteList = async (listId) => {
    if (window.api) {
      setLists(lists.filter(l => l._id !== listId));
      setTasks(tasks.filter(t => !t.listId || t.listId._id !== listId));
      
      // If we are currently viewing the deleted list, fallback to All
      if (selectedList === listId) {
        setSelectedList('All');
      }
      
      const success = await window.api.deleteList(listId);
      if (!success) fetchData();
    }
  };

  const generateRandomTasks = async () => {
    if (!window.api) return;
    const count = Math.floor(Math.random() * 6) + 10; // 10 to 15 tasks
    
    for (let i = 0; i < count; i++) {
      const now = new Date();
      // Randomly offset the due time by 0 to 60 seconds into the future
      const offsetSeconds = Math.floor(Math.random() * 60);
      now.setSeconds(now.getSeconds() + offsetSeconds);

      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      
      const isHighPriority = Math.random() > 0.5;
      
      await window.api.createTask({
        title: `Random Task ${i + 1}`,
        notes: `Automatically generated test task.`,
        date: `${year}-${month}-${day}`,
        time: `${hours}:${minutes}`,
        priorityType: isHighPriority ? 'high' : 'normal',
        repeatConfig: {
          interval: Math.floor(Math.random() * 10) + 5, // 5 to 14 seconds
          unit: 'seconds'
        },
        hasAlerted: false
      });
    }
    
    // Refresh to get them all with their _ids
    fetchData();
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [isTaskDetailOpen, setIsTaskDetailOpen] = useState(false);

  const value = {
    lists,
    tasks,
    selectedList,
    setSelectedList,
    addList,
    addTask,
    editTask,
    deleteTask,
    deleteList,
    toggleTaskComplete,
    generateRandomTasks,
    searchQuery,
    setSearchQuery,
    isTaskDetailOpen,
    setIsTaskDetailOpen
  };

  return (
    <RemindersContext.Provider value={value}>
      {children}
    </RemindersContext.Provider>
  );
};
