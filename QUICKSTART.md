# Quick Start Guide - FlightFinder AI

## Prerequisites

- Python 3.9+
- Node.js 18+
- OpenRouter API Key
- Amadeus API Key (free tier)

## 1. Initial Setup

### Clone or Navigate to Project
```powershell
cd "c:\Users\footb\Desktop\New folder (2)"
```

### Copy Environment Variables
```powershell
copy .env.example .env
```

Edit `.env` with your actual API keys:
- Get OpenRouter key from: https://openrouter.ai
- Get Amadeus keys from: https://developers.amadeus.com

## 2. Backend Setup

### Open PowerShell and navigate to backend:
```powershell
cd backend
```

### Create Virtual Environment
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

If you get an execution policy error, run:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Install Dependencies
```powershell
pip install -r requirements.txt
```

### Initialize Database
```powershell
# The database will be created automatically on first run
# But you can also run migrations manually:
alembic upgrade head
```

### Start Backend Server
```powershell
uvicorn app.main:app --reload --port 8000
```

Backend will be running at: http://localhost:8000
API docs at: http://localhost:8000/docs

## 3. Frontend Setup

### Open NEW PowerShell window and navigate to frontend:
```powershell
cd "c:\Users\footb\Desktop\New folder (2)\frontend"
```

### Install Dependencies
```powershell
npm install
```

### Start Development Server
```powershell
npm run dev
```

Frontend will be running at: http://localhost:3000

## 4. Test the Application

1. Open browser to http://localhost:3000
2. Click "Sign up"
3. Choose an accessibility role:
   - **Normal**: Standard interface
   - **Deaf/Mute**: ASL camera enabled (20-40-40 layout)
   - **Blind**: Voice input enabled (40-20-40 layout)
4. Create account and login
5. Try asking: "Find flights from Delhi to Dubai tomorrow"

## 5. Common Issues & Solutions

### Backend Issues

**Port 8000 already in use:**
```powershell
# Find and kill process
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

**Module not found:**
```powershell
pip install -r requirements.txt --upgrade
```

**Database errors:**
```powershell
# Delete and recreate database
Remove-Item flightfinder.db
alembic upgrade head
```

### Frontend Issues

**Port 3000 already in use:**
```powershell
# Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Module not found:**
```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

**API connection errors:**
- Check backend is running on port 8000
- Verify NEXT_PUBLIC_API_URL in .env.local

## 6. API Endpoints

### Authentication
- `POST /auth/signup` - Create account
- `POST /auth/login` - Login
- `GET /auth/me` - Get current user

### Chat
- `POST /chat` - Send message to AI agent

### Flights
- `POST /flights/search` - Search flights
- `GET /flights/mock` - Get mock data

### Trips
- `GET /trips` - Get trip history
- `POST /trips` - Save trip
- `DELETE /trips/{id}` - Delete trip

### ASL
- `GET /asl/camera` - Camera status

## 7. Development Tips

### Hot Reload
Both frontend and backend support hot reload:
- Backend: Automatic with `--reload` flag
- Frontend: Automatic with Next.js

### Viewing Logs
- Backend: Check terminal running uvicorn
- Frontend: Check browser console (F12)

### Database Inspection
```powershell
# Install SQLite viewer
# Or use DB Browser for SQLite
# Or use VS Code SQLite extension
```

### Testing APIs
- Use backend Swagger UI: http://localhost:8000/docs
- Or use Postman/Insomnia

## 8. Production Deployment (Optional)

### Using Docker Compose
```powershell
docker-compose up -d
```

This will start:
- Backend on port 8000
- Frontend on port 3000
- PostgreSQL on port 5432

### Manual Production Build

**Backend:**
```powershell
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

**Frontend:**
```powershell
npm run build
npm run start
```

## 9. Features to Test

✅ **Authentication**
- Sign up with different roles
- Login/logout
- Token persistence

✅ **Chat Interface**
- Send messages
- Receive AI responses
- Intent extraction

✅ **Flight Search**
- Natural language queries
- Real-time results
- Fallback mock data

✅ **ASL Camera** (Deaf/Mute)
- Start/stop webcam
- Video feed display

✅ **Voice Input** (Blind)
- Start/stop microphone
- Audio visualizer
- Speech recognition

✅ **Trip History**
- View past searches
- Delete trips
- Persistent storage

✅ **Responsive Layout**
- Role-based pane sizes
- Smooth transitions
- Dark theme

## 10. Need Help?

Check:
- Backend logs in terminal
- Frontend console (F12)
- API docs at /docs
- README.md for detailed info

Happy flying! ✈️
