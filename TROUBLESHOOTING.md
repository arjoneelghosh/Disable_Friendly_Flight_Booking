# FlightFinder AI - Troubleshooting Guide

## 🔧 Common Issues & Solutions

### Backend Issues

#### 1. "Port 8000 is already in use"

**Problem:** Another process is using port 8000.

**Solution:**
```powershell
# Find process using port 8000
netstat -ano | findstr :8000

# Kill the process (replace <PID> with actual process ID)
taskkill /PID <PID> /F

# Or use a different port
uvicorn app.main:app --reload --port 8001
```

#### 2. "ModuleNotFoundError: No module named 'app'"

**Problem:** Virtual environment not activated or wrong directory.

**Solution:**
```powershell
# Make sure you're in backend directory
cd backend

# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

#### 3. "ImportError: cannot import name 'settings'"

**Problem:** Missing .env file or incorrect configuration.

**Solution:**
```powershell
# Copy example env file
copy .env.example .env

# Edit .env with your API keys
notepad .env
```

#### 4. "sqlalchemy.exc.OperationalError"

**Problem:** Database file corrupted or locked.

**Solution:**
```powershell
# Delete database and recreate
Remove-Item flightfinder.db

# Run migrations
alembic upgrade head

# Or let the app create it automatically on startup
```

#### 5. "OpenRouter API Error: 401 Unauthorized"

**Problem:** Invalid or missing OpenRouter API key.

**Solution:**
```env
# Add valid API key to .env
OPENROUTER_API_KEY=sk-or-v1-your-actual-key-here
```

Get key from: https://openrouter.ai

#### 6. "Amadeus API Error: Invalid credentials"

**Problem:** Invalid Amadeus API credentials.

**Solution:**
```env
# Add valid credentials to .env
AMADEUS_API_KEY=your-api-key
AMADEUS_API_SECRET=your-api-secret
```

**Note:** App will use mock data if Amadeus fails, so this is optional for testing.

---

### Frontend Issues

#### 1. "Port 3000 is already in use"

**Problem:** Another Next.js app or process is using port 3000.

**Solution:**
```powershell
# Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use a different port
# Edit package.json "dev" script:
"dev": "next dev -p 3001"
```

#### 2. "Module not found: Can't resolve 'react'"

**Problem:** Dependencies not installed properly.

**Solution:**
```powershell
# Delete node_modules and reinstall
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

#### 3. "Cannot connect to backend API"

**Problem:** Backend not running or wrong API URL.

**Solution:**
1. Make sure backend is running on port 8000
2. Check browser console for errors
3. Verify API URL:
```javascript
// Should be in .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### 4. "CORS Error"

**Problem:** Backend CORS not configured for frontend URL.

**Solution:**
Backend `main.py` should have:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### 5. "localStorage is not defined"

**Problem:** Server-side rendering trying to access localStorage.

**Solution:**
Add client-side check:
```typescript
if (typeof window !== 'undefined') {
    localStorage.getItem('token');
}
```

#### 6. "Tailwind styles not working"

**Problem:** PostCSS or Tailwind not configured.

**Solution:**
```powershell
# Reinstall Tailwind
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

---

### Database Issues

#### 1. "Table doesn't exist"

**Problem:** Database migrations not run.

**Solution:**
```powershell
cd backend
alembic upgrade head
```

#### 2. "Database is locked"

**Problem:** Another process is using the SQLite file.

**Solution:**
```powershell
# Close all connections
# Restart backend server
# Or delete and recreate database
```

#### 3. "Cannot add column with default NULL"

**Problem:** Alembic migration issue.

**Solution:**
```powershell
# Reset database
Remove-Item flightfinder.db
alembic upgrade head
```

---

### Authentication Issues

#### 1. "401 Unauthorized" on API calls

**Problem:** JWT token expired or invalid.

**Solution:**
1. Logout and login again
2. Check token in localStorage (F12 -> Application)
3. Verify backend JWT_SECRET matches

#### 2. "User already exists"

**Problem:** Email already registered.

**Solution:**
- Use different email
- Or delete user from database:
```sql
-- Connect to SQLite
sqlite3 backend/flightfinder.db
DELETE FROM users WHERE email = 'your@email.com';
```

#### 3. "Cannot read properties of null (reading 'role')"

**Problem:** User object not loaded from localStorage.

**Solution:**
1. Check if token exists in localStorage
2. Verify token is valid
3. Try logging out and back in

---

### API Integration Issues

#### 1. "OpenRouter timeout"

**Problem:** API taking too long to respond.

**Solution:**
```python
# Increase timeout in chat_routes.py
async with httpx.AsyncClient(timeout=60.0) as client:
```

#### 2. "Amadeus returns empty results"

**Problem:** Invalid airport codes or no flights available.

**Solution:**
- Use IATA codes (e.g., "DEL", "DXB", "JFK")
- Try different dates
- Check Amadeus test API limits
- App will use mock data as fallback

#### 3. "Chat agent not extracting flight info"

**Problem:** GPT-4 not following format or prompt issue.

**Solution:**
1. Check OpenRouter API key is valid
2. Review system prompt in `chat_routes.py`
3. Try simpler queries: "Flights from DEL to DXB on 2025-10-30"

---

### Camera/Microphone Issues

#### 1. "Camera permission denied"

**Problem:** Browser blocked camera access.

**Solution:**
1. Click lock icon in address bar
2. Allow camera access
3. Refresh page
4. Chrome: chrome://settings/content/camera

#### 2. "Microphone not working"

**Problem:** Browser blocked microphone or not supported.

**Solution:**
1. Check browser permissions
2. Verify browser supports Web Speech API
3. Chrome/Edge work best
4. Firefox: Enable media.webspeech.recognition.enable

#### 3. "Camera shows black screen"

**Problem:** Camera in use by another app.

**Solution:**
1. Close other apps using camera
2. Restart browser
3. Check device manager for camera status

---

### Deployment Issues

#### 1. "Docker container won't start"

**Problem:** Port conflicts or missing env vars.

**Solution:**
```powershell
# Check logs
docker-compose logs

# Rebuild containers
docker-compose down
docker-compose up --build
```

#### 2. "Database migrations fail in Docker"

**Problem:** Database not initialized.

**Solution:**
```powershell
# Run migrations in container
docker-compose exec backend alembic upgrade head
```

#### 3. "Frontend can't reach backend"

**Problem:** Docker network issue or wrong API URL.

**Solution:**
```yaml
# In docker-compose.yml, use service names:
NEXT_PUBLIC_API_URL=http://backend:8000
```

---

### Performance Issues

#### 1. "Slow API responses"

**Possible causes:**
- OpenRouter API latency
- Amadeus API timeout
- Database queries not optimized

**Solutions:**
```python
# Add database indexes
# Cache API responses
# Use async/await properly
# Add loading states
```

#### 2. "Frontend feels sluggish"

**Solutions:**
```powershell
# Build for production
npm run build
npm run start

# Check bundle size
npm run build -- --analyze
```

#### 3. "Database getting large"

**Solution:**
```sql
-- Clean old trips
DELETE FROM trips WHERE created_at < date('now', '-30 days');

-- Vacuum database
VACUUM;
```

---

## 🐛 Debugging Tips

### Backend Debugging
```python
# Add logging
import logging
logging.basicConfig(level=logging.DEBUG)

# Print requests
print(f"Request: {request.method} {request.url}")

# Check database
from app.database import SessionLocal
db = SessionLocal()
users = db.query(User).all()
print(users)
```

### Frontend Debugging
```typescript
// Console logging
console.log('User:', user);
console.log('API Response:', response);

// React DevTools (Chrome extension)
// Check component props and state

// Network tab (F12)
// Check API requests/responses
```

### Common Debug Commands
```powershell
# Backend
cd backend
.\venv\Scripts\Activate.ps1
python -m app.main

# Frontend
cd frontend
npm run dev -- --verbose

# Database
sqlite3 backend/flightfinder.db
.tables
SELECT * FROM users;

# Check ports
netstat -ano | findstr :8000
netstat -ano | findstr :3000
```

---

## 📞 Getting Help

### Check These First
1. ✅ Both backend and frontend running?
2. ✅ .env file configured with API keys?
3. ✅ Dependencies installed?
4. ✅ Browser console for errors? (F12)
5. ✅ Backend logs in terminal?

### Useful Commands
```powershell
# Restart everything
taskkill /F /IM node.exe
taskkill /F /IM python.exe

# Fresh install
cd backend
Remove-Item -Recurse venv
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

cd ..\frontend
Remove-Item -Recurse node_modules
npm install
```

### Log Locations
- **Backend logs**: Terminal running uvicorn
- **Frontend logs**: Browser console (F12)
- **Database**: `backend/flightfinder.db`
- **API docs**: http://localhost:8000/docs

---

## 🔍 Quick Diagnostics

Run these checks if something isn't working:

### Health Check
```powershell
# Backend health
curl http://localhost:8000/health

# Frontend health
curl http://localhost:3000
```

### API Test
```powershell
# Test login endpoint
curl -X POST http://localhost:8000/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"test@test.com\",\"password\":\"test123\"}'
```

### Database Check
```powershell
cd backend
sqlite3 flightfinder.db "SELECT COUNT(*) FROM users;"
```

---

**Still having issues?**
1. Check all documentation files (README, QUICKSTART)
2. Review the error messages carefully
3. Search error messages online
4. Check API documentation at /docs
5. Ensure all prerequisites are installed

---

**Last Resort:**
```powershell
# Nuclear option - fresh start
Remove-Item -Recurse backend\venv
Remove-Item backend\flightfinder.db
Remove-Item -Recurse frontend\node_modules
Remove-Item -Recurse frontend\.next

# Then run setup again
.\setup.ps1
```
