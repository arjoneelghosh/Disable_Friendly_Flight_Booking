# 🚀 FlightFinder AI - Startup Guide

## ⚠️ IMPORTANT: Follow These Steps Exactly

### Step 1: Close Everything First
1. Close ALL browser tabs with `localhost:3000` or `localhost:8000`
2. Close ALL PowerShell/terminal windows
3. Wait 5 seconds

### Step 2: Clean Restart
1. Open PowerShell in the project folder: `C:\Users\footb\Desktop\New folder (2)`
2. Run: `.\restart-clean.ps1`
3. Wait for both servers to start (about 15 seconds)
4. You should see "Startup Complete!" message

### Step 3: Clear Browser Storage (CRITICAL!)
1. Open browser to `http://localhost:3000`
2. Press `F12` to open Developer Tools
3. Click "Application" tab (Chrome) or "Storage" tab (Firefox)
4. On the left, click "Local Storage" → `http://localhost:3000`
5. **DELETE** the `token` entry (right-click → Delete)
6. **DELETE** the `user` entry (right-click → Delete)
7. Close DevTools
8. Press `Ctrl+Shift+R` to hard refresh the page

### Step 4: Create New Account
1. Click "Sign Up"
2. Use a **NEW** email you haven't used before (e.g., `mynewemail@test.com`)
3. Create a password
4. Enter your name
5. Select accessibility mode
6. Click "Create Account"

### Step 5: Test the Modules
1. After signup, you should see the dashboard
2. Try these features:
   - **Chat**: Type "I need a flight to Paris" in the chat
   - **Trip History**: Click "Trips" in the sidebar (should show empty list, not error)
   - **Flight Search**: Try searching for flights

### Step 6: Run Module Tests (Optional)
1. Open a NEW PowerShell window
2. Navigate to project folder
3. Run: `.\test-modules.ps1`
4. Check which tests pass or fail

---

## 🔧 Troubleshooting

### If you get "Failed to load trips" or 401 errors:
1. Check the **backend PowerShell window** - look for errors
2. Check if token has `sub` as string (Test 3 in test-modules.ps1)
3. Try the module test script to see detailed errors

### If backend won't start:
```powershell
cd backend
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000
```
Watch for error messages in the output.

### If frontend won't start:
```powershell
cd frontend
npm run dev
```

---

## 📝 What Should Work After Correct Restart:

✅ Health check: http://localhost:8000/health  
✅ API docs: http://localhost:8000/docs  
✅ Signup new users  
✅ Login existing users  
✅ Get trip history (empty or with trips)  
✅ Chat with AI assistant  
✅ Search for flights  

---

## ❌ Common Mistakes:

1. **Not clearing browser storage** - Old tokens cause 401 errors
2. **Using an existing email** - Creates conflicts
3. **Not waiting for servers to fully start** - Takes 10-15 seconds
4. **Backend cache not cleared** - restart-clean.ps1 handles this

---

## 🆘 If Nothing Works:

Run this diagnostic:
```powershell
# Check if backend is running
curl http://localhost:8000/health

# Check if Python is loading correct files
cd backend
python -c "from app.routes import auth_routes; import inspect; print(inspect.getsourcefile(auth_routes))"
```

Then share the output with me.
