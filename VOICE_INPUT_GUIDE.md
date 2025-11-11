# 🎤 Voice Input Troubleshooting Guide

## Common Issues and Solutions

### 1. "Network Error"
**Cause:** Web Speech API requires internet connection for speech-to-text processing.

**Solutions:**
- ✅ Check your internet connection
- ✅ The Speech Recognition API uses Google's servers (requires internet)
- ✅ Make sure you're not behind a strict firewall

---

### 2. "Microphone Access Denied"
**Cause:** Browser doesn't have permission to access your microphone.

**Solutions:**
1. Click the 🔒 lock icon in the browser address bar
2. Find "Microphone" permission
3. Set it to "Allow"
4. Refresh the page (Ctrl+Shift+R)

---

### 3. "Speech Recognition Not Supported"
**Cause:** Your browser doesn't support the Web Speech API.

**Supported Browsers:**
- ✅ Google Chrome (recommended)
- ✅ Microsoft Edge
- ✅ Safari (Mac/iOS)
- ❌ Firefox (limited support)
- ❌ Internet Explorer (not supported)

**Solution:** Use Google Chrome or Microsoft Edge

---

### 4. "No Microphone Found"
**Cause:** No microphone device detected.

**Solutions:**
1. Plug in your microphone/headset
2. Windows Settings → System → Sound → Input
3. Make sure your microphone shows up
4. Test microphone by speaking (green bar should move)
5. Refresh browser and try again

---

## Testing Voice Input

### Quick Test:
1. Open the app: http://localhost:3000
2. Click the **"Start"** button under Voice Input
3. Allow microphone when browser asks
4. Speak clearly: "Hello, test one two three"
5. You should see your words appear on screen

### Browser Console Check:
Press **F12** → Console tab → Look for:
- ✅ "Speech recognition started" (good!)
- ❌ "Speech recognition error: network" (need internet)
- ❌ "Speech recognition error: not-allowed" (need permissions)

---

## Advanced: HTTPS Requirement (Production)

⚠️ **Important for deployment:**
- Web Speech API requires **HTTPS** in production
- `localhost` works fine (doesn't need HTTPS)
- When deploying, make sure you have SSL certificate

---

## Alternative: If Voice Input Doesn't Work

You can still use the app fully! Just type in the chat box instead:
- Type: "I need a flight to Paris"
- The AI will respond the same way
- Voice is an optional feature for accessibility

---

## System Requirements

✅ **Minimum:**
- Windows 10/11, macOS 10.14+, or modern Linux
- Chrome 25+ or Edge 79+
- Working microphone
- Internet connection

✅ **Recommended:**
- Chrome or Edge (latest version)
- Good quality USB microphone or headset
- Stable internet (3+ Mbps)

---

## Still Not Working?

Run this diagnostic in browser console (F12):

```javascript
// Check if Speech Recognition exists
console.log('SpeechRecognition:', 
  'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
);

// Check microphone access
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(() => console.log('✓ Microphone access granted'))
  .catch(err => console.error('✗ Microphone error:', err));
```

Copy the output and share it for further help.
