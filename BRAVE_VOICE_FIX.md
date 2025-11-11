# Brave Browser - Voice Input Fix

## The Problem
Brave browser blocks Google's Web Speech API by default for privacy reasons.

## Solution: Enable Speech Recognition in Brave

### Step 1: Open Brave Settings
1. Open Brave browser
2. Type in address bar: `brave://settings/`
3. Press Enter

### Step 2: Go to Privacy and Security
1. Click "Privacy and security" in the left sidebar
2. Click "Site and Shields Settings"

### Step 3: Allow Microphone Access
1. Scroll down to "Microphone"
2. Click "Microphone"
3. Make sure toggle is ON for "Sites can ask to use your microphone"
4. Check "Not allowed" list - remove localhost if present

### Step 4: Disable Fingerprinting Protection (for localhost)
1. Go back to "Site and Shields Settings"
2. Click "Additional content settings"
3. Find "Fingerprinting blocking"
4. Set it to "Allow all fingerprinting" OR
5. Add exception for localhost:
   - Click "Add" under "Allowed to use fingerprinting"
   - Enter: `http://localhost:3000`
   - Click "Add"

### Step 5: Allow Google API Connections
1. In Brave settings, go to: `brave://settings/shields`
2. Under "Block trackers & ads", consider setting to "Standard" (not Aggressive)
3. OR add exception for localhost

### Step 6: Test Again
1. Restart Brave completely (close all windows)
2. Open your app: http://localhost:3000
3. Try voice input again

---

## Alternative: Use Chrome for Development

Since Brave is privacy-focused and blocks many APIs, for development:

1. Install Chrome: https://www.google.com/chrome/
2. Use Chrome for development/testing
3. Use Brave for regular browsing

Chrome is the standard for Web Speech API testing.

---

## Quick Test Commands

Run these in PowerShell:

```powershell
# Open Brave settings
Start-Process "brave://settings/"

# If Chrome is installed, open app in Chrome
Start-Process "chrome.exe" "http://localhost:3000"
```

---

## Why This Happens

Brave's mission is privacy, so it blocks:
- ✗ Google trackers
- ✗ Fingerprinting APIs
- ✗ Third-party API calls (including Google Speech)
- ✗ Cross-origin requests to Google services

This is GOOD for privacy, but breaks Web Speech API which requires Google's servers.
