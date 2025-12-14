// Keep service worker alive
let keepAliveInterval;

function keepServiceWorkerAlive() {
  keepAliveInterval = setInterval(() => {
    console.log('Service worker keepalive ping');
  }, 20000); // Ping every 20 seconds
}

// Initialize extension
chrome.runtime.onInstalled.addListener(async () => {
  console.log('RemindMe Pro extension installed');

  // Keep service worker alive
  keepServiceWorkerAlive();

  // Clear any existing alarms
  await chrome.alarms.clearAll();

  // Create alarm for checking reminders every 30 seconds for better accuracy
  chrome.alarms.create("checkReminders", {
    delayInMinutes: 0.1, // Start checking after 6 seconds
    periodInMinutes: 0.5 // Check every 30 seconds
  });

  console.log('Alarm created for reminder checking');

  // Force notification permission and test
  try {
    // Always create a test notification to verify it works
    chrome.notifications.create('install_test', {
      type: 'basic',
      title: 'RemindMe Pro Installed',
      message: 'Extension is ready! Notifications are enabled.',
      priority: 2,
      requireInteraction: false,
      silent: false
    }, (notificationId) => {
      if (chrome.runtime.lastError) {
        console.error('Install notification failed:', chrome.runtime.lastError);
      } else {
        console.log('Install notification created:', notificationId);
        // Clear after 5 seconds
        setTimeout(() => {
          chrome.notifications.clear('install_test');
        }, 5000);
      }
    });
  } catch (error) {
    console.error('Error creating install notification:', error);
  }
});

// Keep service worker alive on startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Service worker started');
  keepServiceWorkerAlive();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  console.log('Alarm triggered:', alarm.name);
  if (alarm.name === "checkReminders") {
    checkTasks();
  }
});

// Ensure service worker stays active
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);

  if (message.type === 'keepAlive') {
    sendResponse({ status: 'alive' });
  }

  if (message.play) {
    // Handle audio playback in offscreen document
    sendResponse({ status: 'audio_handled' });
  }

  if (message.type === 'testNotification') {
    // Manual test alert - NO NEW TABS
    console.log('Creating manual test alert...');

    const testMessage = '🔔 TEST ALERT!\n\nIf you see this popup, the reminder system is working perfectly!\n\nTime: ' + new Date().toLocaleTimeString();

    try {
      // Try to inject into current active tab only
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0] && !tabs[0].url.startsWith('chrome://') && !tabs[0].url.startsWith('chrome-extension://')) {
          chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: (message) => {
              alert(message);
            },
            args: [testMessage]
          }).then(() => {
            sendResponse({ status: 'test_sent' });
          }).catch((error) => {
            console.log('Cannot inject into this tab:', error);
            sendResponse({ status: 'test_failed', error: 'Cannot show alert on this page type' });
          });
        } else {
          sendResponse({ status: 'test_failed', error: 'No suitable tab available for alert' });
        }
      });
    } catch (error) {
      console.error('Test alert failed:', error);
      sendResponse({ status: 'test_failed', error: error.message });
    }
  }

  if (message.type === 'checkTasksNow') {
    // Manual task check
    console.log('Manual task check requested');
    checkTasks();
    sendResponse({ status: 'tasks_checked' });
  }

  if (message.type === 'forceNotification') {
    // Force an alert immediately - NO NEW TABS
    console.log('Force alert requested');

    const forceMessage = '🚨 FORCE ALERT TEST!\n\nThis is a forced alert to test the reminder system!\n\nTime: ' + new Date().toLocaleTimeString();

    try {
      // Find any suitable tab for the alert
      chrome.tabs.query({}, (tabs) => {
        let alertShown = false;

        for (let tab of tabs) {
          if (!alertShown && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
            chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: (message) => {
                alert(message);
              },
              args: [forceMessage]
            }).then(() => {
              sendResponse({ status: 'force_sent' });
            }).catch(() => {
              sendResponse({ status: 'force_failed', error: 'Could not inject alert' });
            });
            alertShown = true;
            break;
          }
        }

        if (!alertShown) {
          sendResponse({ status: 'force_failed', error: 'No suitable tabs available' });
        }
      });
    } catch (error) {
      console.error('Force alert failed:', error);
      sendResponse({ status: 'force_failed', error: error.message });
    }
  }

  return true; // Keep message channel open
});

async function playSound() {
  try {
    // Create offscreen document if it doesn't exist
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
    });

    if (existingContexts.length === 0) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Play notification sound for reminders',
      });
    }

    // Send message to play audio
    chrome.runtime.sendMessage({ play: true, source: 'notification.mp3' });
  } catch (error) {
    console.error('Error playing sound:', error);
  }
}

function showReminderAlert(message, taskText) {
  // 1. Show native notification
  chrome.notifications.create('reminder_' + Date.now(), {
    type: 'basic',
    iconUrl: 'icon16.png',
    title: 'RemindMe Pro',
    message: message,
    priority: 2,
    requireInteraction: true
  });

  // 2. Open extension window/tab
  const url = taskText ? `index.html?reminder=${encodeURIComponent(taskText)}` : 'index.html';
  chrome.windows.create({
    url: url,
    type: 'popup',
    width: 400,
    height: 600,
    focused: true
  });
}

function checkTasks() {
  console.log('Checking tasks at:', new Date().toLocaleTimeString());

  chrome.storage.local.get(['reminder_tasks'], (result) => {
    const tasks = result.reminder_tasks || [];
    console.log('Found tasks:', tasks.length);

    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const todayStr = now.toISOString().split('T')[0];
    const currentTimeStr = `${currentHours.toString().padStart(2, '0')}:${currentMinutes.toString().padStart(2, '0')}`;

    console.log('Current time:', currentTimeStr, 'Date:', todayStr);

    let tasksUpdated = false;

    const updatedTasks = tasks.map(task => {
      if (task.completed) return task;

      const [taskHours, taskMinutes] = task.time.split(':').map(Number);
      const isTimeMatch = currentHours === taskHours && currentMinutes === taskMinutes;

      console.log(`Task "${task.text}": scheduled for ${task.time}, current: ${currentTimeStr}, match: ${isTimeMatch}`);

      if (isTimeMatch) {
        // Logic for recurrence
        const isIndefinite = task.endDate === 'always';
        const isWithinDateRange = isIndefinite || (todayStr <= task.endDate);
        const isAfterStartDate = todayStr >= task.startDate;
        const notTriggeredToday = task.lastTriggered !== todayStr;

        console.log(`Task conditions - Start: ${isAfterStartDate}, Range: ${isWithinDateRange}, NotTriggered: ${notTriggeredToday}`);

        if (isAfterStartDate && isWithinDateRange && notTriggeredToday) {
          console.log('Triggering notification for task:', task.text);

          // 1. Play Sound
          playSound();

          // 2. Show Alert - Works even when all tabs are closed
          console.log('Showing alert for task:', task.text);

          // Create alert message with current time
          const currentTime = new Date().toLocaleTimeString();
          const alertMessage = `🔔 REMINDER ALERT!\n\n⏰ ${task.text}\n\nTime: ${currentTime}`;

          // Multiple methods to ensure alert shows
          showReminderAlert(alertMessage, task.text);

          // Update task
          task.lastTriggered = todayStr;

          // AUTO-COMPLETE if one-time
          if (!task.isRecurring) {
            task.completed = true;
          }

          tasksUpdated = true;
        }
      }
      return task;
    });

    if (tasksUpdated) {
      chrome.storage.local.set({ reminder_tasks: updatedTasks }, () => {
        console.log('Tasks updated in storage');
      });
    }
  });
}

// Handle notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.notifications.clear(notificationId);
});