# 🔔 RemindMe Pro - Chrome Extension

A sleek Chrome extension for setting recurring reminders with visual and audio notifications!

## ✨ Features

- 🎨 **Clean violet UI** with smooth animations
- 🔔 **System notifications** that work even when Chrome is minimized
- 🎵 **Audio alerts** with custom notification sounds
- 🔄 **Recurring reminders** (daily, weekly, monthly, yearly, or forever)
- 📅 **Flexible scheduling** with date and time selection
- ✅ **Task completion tracking**
- 💾 **Local storage** - your reminders are saved locally

## 🚀 Installation

1. **Build the extension:**
   ```bash
   cd reminder-extension
   npm install
   npm run build
   ```

2. **Load in Chrome:**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `dist` folder from this project

3. **Enable notifications:**
   - Click on the extension icon
   - If you see a warning about notifications, go to Chrome Settings
   - Navigate to Privacy and Security > Site Settings > Notifications
   - Make sure notifications are allowed for Chrome extensions

## 🎯 How to Use

1. **Click the extension icon** in your Chrome toolbar
2. **Enter your reminder text** (e.g., "Take a break!")
3. **Set the time** when you want to be reminded
4. **Choose the date** to start the reminder
5. **Select duration:**
   - One-time reminder
   - Repeat for 7 days, 30 days, 6 months, 1 year
   - Repeat forever (daily)
6. **Click "SET REMINDER!"**

## 🔧 Troubleshooting

### Notifications Not Working?
- **Check Chrome notification permissions:**
  - Go to `chrome://settings/content/notifications`
  - Make sure notifications are allowed
  - Check if the extension has permission

- **Enable system notifications:**
  - Windows: Check Windows notification settings
  - Mac: Check System Preferences > Notifications
  - Linux: Check your desktop environment's notification settings

### Audio Not Playing?
- Make sure your system volume is up
- Check if Chrome has audio permissions
- Try clicking on a webpage first (Chrome requires user interaction for audio)

### Extension Not Loading?
- Make sure you built the project (`npm run build`)
- Load the `dist` folder, not the root folder
- Check the Chrome Extensions page for error messages
- Try reloading the extension

## 🎨 UI Features

- **Elegant violet gradient backgrounds**
- **Smooth animations and transitions**
- **Clean notification overlays**
- **Intuitive task management interface**
- **Responsive design elements**

## 🛠️ Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Lint code
npm run lint
```

## 📝 Technical Details

- **React 19** with modern hooks
- **Tailwind CSS** for styling
- **Vite** for fast development and building
- **Chrome Extension Manifest V3**
- **Lucide React** for icons
- **Chrome APIs:** storage, alarms, notifications, offscreen

## 🎉 Enjoy Your Reminders!

Your reminders will now pop up with fun animations, play sounds, and help you stay on track with a smile! 🚀