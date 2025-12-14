# 🚀 RemindMe Pro - Complete Setup Guide

## 📋 Step-by-Step Installation

### 1. **Load the Extension**
1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `dist` folder from this project
5. The extension should appear with a "R" icon

### 2. **Enable Notifications**
1. Go to `chrome://settings/content/notifications`
2. Make sure "Sites can ask to send notifications" is ON
3. Look for your extension in the list and make sure it's allowed

### 3. **Windows Notification Settings**
1. Open Windows Settings (Win + I)
2. Go to System > Notifications & actions
3. Make sure "Get notifications from apps and other senders" is ON
4. Scroll down and make sure Chrome is allowed to send notifications

### 4. **Test the Extension**
1. Click the extension icon in Chrome toolbar
2. You should see status indicators showing:
   - Notifications: ✅ (if enabled) or ❌ (if disabled)
   - Service Worker: ✅ (if active) or ❌ (if inactive)

### 5. **Test Notifications**
1. Click "Test Now" - Should show a system notification immediately
2. Click "+1min Test" - Adds a reminder for 1 minute from now
3. Close the extension popup and wait 1 minute
4. You should get a system notification on your desktop

## 🔧 Troubleshooting

### ❌ Service Worker Shows Inactive
1. Go to `chrome://extensions/`
2. Find RemindMe Pro and click "Reload"
3. Check if service worker becomes active

### ❌ No System Notifications
1. **Check Chrome notifications:**
   - `chrome://settings/content/notifications`
   - Make sure notifications are allowed

2. **Check Windows notifications:**
   - Windows Settings > System > Notifications
   - Enable notifications for Chrome

3. **Restart Chrome completely**
   - Close all Chrome windows
   - Reopen Chrome and test again

### ❌ Extension Won't Load
1. Make sure you're loading the `dist` folder, not the root folder
2. Check for errors in `chrome://extensions/`
3. Try rebuilding: `npm run build`

## 🎯 How to Use

### Adding Reminders
1. Enter your reminder text
2. Set the time (24-hour format)
3. Choose the start date
4. Select duration:
   - One-time: Reminds once and completes
   - 7 days, 30 days, etc.: Repeats daily for that period
   - Forever: Repeats daily indefinitely

### Managing Tasks
- ✅ Click the circle to mark complete
- 🗑️ Hover over a task and click trash to delete
- 📋 Switch between "Upcoming" and "Completed" tabs

## 🔔 Notification Behavior

- **System notifications** appear even when Chrome is minimized
- **Audio alerts** play with each notification
- **In-app notifications** show when the extension is open
- **Auto-completion** for one-time reminders
- **Daily recurrence** for recurring reminders

## 🐛 Debug Information

If notifications aren't working:

1. **Check browser console:**
   - Right-click extension popup → Inspect
   - Look for error messages in Console tab

2. **Check background script:**
   - Go to `chrome://extensions/`
   - Click "service worker (Inactive)" link
   - Check console for errors

3. **Manual testing:**
   - Use "Test Now" for immediate notification
   - Use "Check Tasks" to manually trigger task checking
   - Use "+1min Test" for timed testing

## ✅ Success Indicators

You'll know it's working when:
- ✅ Both status indicators show green checkmarks
- ✅ "Test Now" shows a system notification
- ✅ Timed reminders appear as desktop notifications
- ✅ Service worker stays active in extensions page

## 📞 Still Having Issues?

If notifications still don't work after following this guide:

1. **Try a different browser** (Edge, Firefox) to test if it's Chrome-specific
2. **Check antivirus software** - some block notifications
3. **Try on a different computer** to isolate the issue
4. **Check Windows Focus Assist** - make sure it's not blocking notifications

The extension is now fully configured and should work reliably! 🎉