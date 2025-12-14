let activeAudio = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.play) {
    try {
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      }

      activeAudio = new Audio(msg.source);
      activeAudio.volume = 0.7;

      activeAudio.play()
        .then(() => {
          sendResponse({ success: true });
        })
        .catch(err => {
          console.error("Audio play failed:", err);
          sendResponse({ success: false, error: err.message });
        });

      return true;
    } catch (error) {
      console.error("Error creating audio:", error);
      sendResponse({ success: false, error: error.message });
    }
  } else if (msg.action === 'stop') {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    sendResponse({ success: true });
  }
});