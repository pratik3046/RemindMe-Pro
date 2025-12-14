import { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Trash2,
  Plus,
  Calendar,
  Clock,
  CheckCircle,
  Repeat,
  Infinity
} from 'lucide-react';

export default function App() {
  const [tasks, setTasks] = useState([]);

  // Form State
  const [newTask, setNewTask] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('once');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [notification, setNotification] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [serviceWorkerActive, setServiceWorkerActive] = useState(true);

  const audioRef = useRef(null);

  // Check notification permission on load
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.notifications) {
      chrome.notifications.getPermissionLevel((level) => {
        setPermissionGranted(level === 'granted');
        console.log('Notification permission:', level);
      });
    }

    // Keep service worker alive
    const keepAlive = setInterval(() => {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ type: 'keepAlive' }, () => {
          if (chrome.runtime.lastError) {
            console.log('Service worker may be inactive');
            setServiceWorkerActive(false);
          } else {
            console.log('Service worker is active');
            setServiceWorkerActive(true);
          }
        });
      }
    }, 25000); // Every 25 seconds

    return () => clearInterval(keepAlive);
  }, []);

  // Test notification function
  const testNotification = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      // Send message to background script for better reliability
      chrome.runtime.sendMessage({ type: 'testNotification' }, () => {
        if (chrome.runtime.lastError) {
          console.error('Test notification error:', chrome.runtime.lastError);
        } else {
          console.log('Test notification sent to background');
        }
      });
    }
  };

  // Add quick test reminder (30 seconds from now)
  const addTestReminder = () => {
    const now = new Date();
    now.setSeconds(now.getSeconds() + 30);
    const testTime = now.toTimeString().slice(0, 5);
    const todayStr = new Date().toISOString().split('T')[0];

    const testTask = {
      id: Date.now(),
      text: '🚨 30-SECOND TEST REMINDER - This should popup now!',
      time: testTime,
      startDate: todayStr,
      endDate: todayStr,
      durationLabel: 'once',
      isRecurring: false,
      completed: false,
      lastTriggered: null,
      createdAt: new Date().toISOString()
    };

    setTasks([...tasks, testTask]);
    console.log('Added 30-second test reminder for:', testTime);
    alert(`Test reminder set for ${testTime} (30 seconds from now). Keep a webpage open and wait for the alert!`);
  };

  // Load from Chrome Storage
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['reminder_tasks'], (result) => {
        if (result.reminder_tasks) setTasks(result.reminder_tasks);
      });
    }
  }, []);

  // Check for reminder in URL parameters (from background script opening)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reminderText = params.get('reminder');
    if (reminderText) {
      setNotification({ text: reminderText });
    }
  }, []);

  // Save to Chrome Storage
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ reminder_tasks: tasks });
    }
  }, [tasks]);

  // In-app check (visual only)
  useEffect(() => {
    const interval = setInterval(checkReminders, 10000);
    return () => clearInterval(interval);
  }, [tasks]);

  const checkReminders = () => {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const todayStr = now.toISOString().split('T')[0];

    tasks.forEach(task => {
      if (task.completed) return;
      const [taskHours, taskMinutes] = task.time.split(':').map(Number);
      if (currentHours === taskHours && currentMinutes === taskMinutes) {
        if (todayStr < task.startDate) return;
        const isIndefinite = task.endDate === 'always';
        const isWithinDateRange = isIndefinite || (todayStr <= task.endDate);

        // Only trigger visual alert if not recurring or if it's a new day for recurring
        if ((!task.isRecurring && task.startDate === todayStr && !task.lastTriggered) ||
          (task.isRecurring && isWithinDateRange && task.lastTriggered !== todayStr)) {
          triggerNotification(task);
        }
      }
    });
  };

  const triggerNotification = (task) => {
    if (audioRef.current) {
      // Reset and play
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.log("Audio blocked", e));
    }
    setNotification(task);

    const todayStr = new Date().toISOString().split('T')[0];
    const updatedTasks = tasks.map(t => {
      if (t.id === task.id) {
        const shouldComplete = !task.isRecurring;
        return {
          ...t,
          lastTriggered: task.isRecurring ? todayStr : true,
          completed: shouldComplete ? true : t.completed
        };
      }
      return t;
    });
    setTasks(updatedTasks);
  };

  const calculateEndDate = (start, durationType) => {
    if (durationType === 'once') return start;
    if (durationType === 'always') return 'always';
    const date = new Date(start);
    switch (durationType) {
      case '7days': date.setDate(date.getDate() + 7); break;
      case '30days': date.setDate(date.getDate() + 30); break;
      case '6months': date.setMonth(date.getMonth() + 6); break;
      case '1year': date.setFullYear(date.getFullYear() + 1); break;
      default: return start;
    }
    return date.toISOString().split('T')[0];
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!newTask || !reminderTime || !startDate) return;

    const task = {
      id: Date.now(),
      text: newTask,
      time: reminderTime,
      startDate: startDate,
      endDate: calculateEndDate(startDate, duration),
      durationLabel: duration,
      isRecurring: duration !== 'once',
      completed: false,
      lastTriggered: null,
      createdAt: new Date().toISOString()
    };

    setTasks([...tasks, task]);
    resetForm();
  };

  const resetForm = () => {
    setNewTask('');
    setReminderTime('');
    setDuration('once');
  };

  const toggleComplete = (id) => setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  const deleteTask = (id) => setTasks(tasks.filter(t => t.id !== id));

  const formatTime = (timeStr) => {
    const [hours, minutes] = timeStr.split(':');
    return new Date(0, 0, 0, hours, minutes).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const filteredTasks = tasks.filter(t => activeTab === 'upcoming' ? !t.completed : t.completed);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Changed source to local file for consistency */}
      <audio ref={audioRef} src="notification.mp3" />

      {/* Info Banner */}


      {/* In-App Notification Overlay */}
      {notification && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-80 text-center transform scale-100 transition-all">
            <div className="w-16 h-16 bg-gradient-to-tr from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-200">
              <Bell className="w-8 h-8 text-white animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Time's Up!</h3>
            <p className="text-gray-600 mb-6 font-medium">{notification.text}</p>
            <button
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.pause();
                  audioRef.current.currentTime = 0;
                }
                if (typeof chrome !== 'undefined' && chrome.runtime) {
                  chrome.runtime.sendMessage({ action: 'stop' });
                }
                setNotification(null);
              }}
              className="bg-gray-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors w-full shadow-lg"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500 p-6 pb-8 text-white shadow-xl rounded-b-[2rem] z-10 relative overflow-hidden">
        {/* Decorative Circles */}
        <div className="absolute top-[-20px] right-[-20px] w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-[-10px] left-[-10px] w-24 h-24 bg-white/10 rounded-full blur-xl"></div>

        <div className="flex justify-between items-center mb-6 relative z-10">
          <h1 className="text-2xl font-bold flex items-center gap-2 tracking-tight">
            <CheckCircle className="w-7 h-7" /> RemindMe
          </h1>
          <span className="text-xs font-semibold bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
            {tasks.filter(t => !t.completed).length} Tasks
          </span>
        </div>

        <form onSubmit={addTask} className="space-y-3 relative z-10">
          <div className="relative group">
            <input
              type="text"
              placeholder="Add a new reminder..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/20 backdrop-blur-md border border-white/10 text-white placeholder-white/60 focus:outline-none focus:bg-white/30 focus:border-white/30 transition-all shadow-sm"
            />
            <Plus className="w-5 h-5 text-white/80 absolute left-3.5 top-3.5 group-focus-within:text-white transition-colors" />
          </div>

          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full pl-9 pr-2 py-2.5 rounded-xl bg-white/10 border border-white/10 text-white text-sm focus:outline-none focus:bg-white/20"
              />
              <Clock className="w-4 h-4 text-white/70 absolute left-3 top-3" />
            </div>

            <div className="flex-1 relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-9 pr-2 py-2.5 rounded-xl bg-white/10 border border-white/10 text-white text-sm focus:outline-none focus:bg-white/20"
              />
              <Calendar className="w-4 h-4 text-white/70 absolute left-3 top-3" />
            </div>
          </div>

          <div className="relative">
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/10 text-white text-sm appearance-none focus:outline-none focus:bg-white/20 cursor-pointer"
            >
              <option className="text-gray-800" value="once">One-time Reminder</option>
              <option className="text-gray-800" value="7days">Repeat for 7 Days</option>
              <option className="text-gray-800" value="30days">Repeat for 30 Days</option>
              <option className="text-gray-800" value="6months">Repeat for 6 Months</option>
              <option className="text-gray-800" value="1year">Repeat for 1 Year</option>
              <option className="text-gray-800" value="always">Repeat Forever</option>
            </select>
            <Repeat className="w-4 h-4 text-white/70 absolute left-3 top-3" />
          </div>

          <button
            type="submit"
            disabled={!newTask || !reminderTime}
            className="w-full bg-white text-orange-600 py-3 rounded-xl font-bold hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-orange-900/20 mt-2 active:scale-95"
          >
            Set Reminder
          </button>
        </form>
      </div>

      {/* Tabs */}
      <div className="flex px-6 mt-4 gap-4">
        {['upcoming', 'completed'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all capitalize ${activeTab === tab
              ? 'bg-white text-orange-600 shadow-sm'
              : 'text-gray-400 hover:text-gray-600 hover:bg-white/50'
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3 pb-20">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400 space-y-3">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
              {activeTab === 'upcoming' ? <Bell className="w-6 h-6 text-gray-300" /> : <CheckCircle className="w-6 h-6 text-gray-300" />}
            </div>
            <p className="text-sm font-medium">No {activeTab} tasks found</p>
          </div>
        ) : (
          filteredTasks.map(task => (
            <div
              key={task.id}
              className="group bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 flex items-start gap-3"
            >
              <button
                onClick={() => toggleComplete(task.id)}
                className={`mt-1 w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${task.completed
                  ? 'bg-green-500 border-green-500 scale-100'
                  : 'border-gray-200 hover:border-orange-400'
                  }`}
              >
                {task.completed && <CheckCircle className="w-4 h-4 text-white" />}
              </button>

              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-gray-800 truncate transition-all ${task.completed ? 'line-through text-gray-400' : ''}`}>
                  {task.text}
                </p>

                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="flex items-center gap-1.5 bg-orange-50 text-orange-600 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide">
                    <Clock className="w-3 h-3" />
                    {formatTime(task.time)}
                  </span>

                  {task.isRecurring ? (
                    <span className="flex items-center gap-1.5 bg-red-50 text-red-600 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide">
                      {task.endDate === 'always' ? <Infinity className="w-3 h-3" /> : <Repeat className="w-3 h-3" />}
                      {task.durationLabel === 'always' ? 'Daily' : task.durationLabel}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide">
                      <Calendar className="w-3 h-3" />
                      {task.startDate === new Date().toISOString().split('T')[0] ? 'Today' : 'Future'}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => deleteTask(task.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all p-1.5 hover:bg-red-50 rounded-lg shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
