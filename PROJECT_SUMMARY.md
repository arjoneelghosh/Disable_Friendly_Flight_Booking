# FlightFinder AI - Project Summary

## 📋 Overview

A full-stack AI-powered flight booking system with adaptive UI designed for accessibility. Built with FastAPI backend and Next.js 14 frontend.

## 🎯 Key Features Implemented

### ✅ Adaptive User Interface
- **3 User Roles**: Deaf/Mute, Blind, Normal
- **Dynamic Layout**: Role-based pane sizing (20-40-40 or 40-20-40)
- **Smooth Transitions**: Framer Motion animations
- **Dark Theme**: Violet accent colors (#6C63FF)
- **Accessibility**: ARIA tags, keyboard navigation, high contrast

### ✅ AI Chat Agent
- **GPT-4 Integration**: Via OpenRouter API
- **Role-Adaptive Prompts**: Custom system prompts for each user type
- **Intent Extraction**: Automatically detects flight search requests
- **Natural Language**: "Find flights from Delhi to Dubai tomorrow"

### ✅ Flight Search
- **Amadeus API Integration**: Real-time flight data (free tier)
- **Mock Fallback**: Works without API keys for testing
- **Flight Cards**: Beautiful UI with price, times, duration, stops
- **Auto-Save**: Searches saved to trip history

### ✅ ASL Camera (Simplified)
- **Webcam Access**: Uses getUserMedia API
- **Start/Stop Controls**: Easy toggle button
- **Video Feed**: Live camera display
- **Future Ready**: Prepared for MediaPipe/Keras integration

### ✅ Voice Input
- **Speech Recognition**: Browser-based (Web Speech API)
- **Audio Visualizer**: Real-time waveform display
- **Transcript Display**: Live text output
- **Start/Stop Controls**: Easy microphone toggle

### ✅ Trip History
- **Persistent Storage**: SQLite database
- **CRUD Operations**: Create, read, delete trips
- **Flight Details**: Stores search queries and results
- **Auto-Refresh**: Real-time updates

### ✅ Authentication
- **JWT Tokens**: Secure authentication
- **Role Selection**: During signup
- **Protected Routes**: Middleware guards
- **Token Persistence**: localStorage

## 🏗️ Architecture

### Backend (FastAPI)
```
backend/
├── app/
│   ├── main.py           # FastAPI app & routes
│   ├── config.py         # Settings & env vars
│   ├── database.py       # SQLAlchemy setup
│   ├── models.py         # User & Trip models
│   ├── schemas.py        # Pydantic schemas
│   ├── auth.py           # JWT authentication
│   └── routes/
│       ├── auth_routes.py    # Signup/login
│       ├── chat_routes.py    # GPT-4 integration
│       ├── flight_routes.py  # Amadeus API
│       ├── trip_routes.py    # Trip history
│       └── asl_routes.py     # ASL camera
├── alembic/              # Database migrations
├── requirements.txt
└── Dockerfile
```

### Frontend (Next.js 14)
```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Landing/redirect
│   │   ├── auth/
│   │   │   ├── login/        # Login page
│   │   │   └── signup/       # Signup with role
│   │   └── dashboard/        # Main app
│   ├── components/
│   │   ├── ui/               # Base components
│   │   ├── ASLCamera.tsx     # Webcam component
│   │   ├── VoiceInput.tsx    # Speech recognition
│   │   ├── ChatPanel.tsx     # Chat interface
│   │   ├── FlightCard.tsx    # Flight display
│   │   └── TripHistory.tsx   # History sidebar
│   ├── lib/
│   │   ├── api.ts            # API client
│   │   └── utils.ts          # Helpers
│   └── types/
│       └── index.ts          # TypeScript types
├── package.json
└── Dockerfile
```

## 🔌 API Endpoints

### Authentication
- `POST /auth/signup` - Create account with role
- `POST /auth/login` - Login and get JWT token
- `GET /auth/me` - Get current user

### Chat
- `POST /chat` - Send message to GPT-4 agent
  - Input: `{ message, role }`
  - Output: `{ response, intent, extracted_data }`

### Flights
- `POST /flights/search` - Search flights
  - Input: `{ origin, destination, depart_date, adults }`
  - Output: `{ flights[], count }`
- `GET /flights/mock` - Get mock flight data

### Trips
- `GET /trips` - Get user's trip history
- `POST /trips` - Save new trip
- `DELETE /trips/{id}` - Delete trip

### ASL
- `GET /asl/camera` - Camera availability status

## 🗄️ Database Schema

### Users Table
```sql
- id: INTEGER (PK)
- email: STRING (UNIQUE)
- password_hash: STRING
- role: STRING (deaf_mute | blind | normal)
- created_at: DATETIME
```

### Trips Table
```sql
- id: INTEGER (PK)
- user_id: INTEGER (FK)
- origin: STRING
- destination: STRING
- depart_date: STRING
- details: JSON
- query: TEXT
- created_at: DATETIME
```

## 🎨 UI Components

### Layout Configurations
| Role       | Chat | Middle | Results | Middle Pane Content |
|------------|------|--------|---------|---------------------|
| Deaf/Mute  | 20%  | 40%    | 40%     | ASL Camera          |
| Blind      | 40%  | 20%    | 40%     | Voice Input         |
| Normal     | 40%  | 20%    | 40%     | Voice Input         |

### Component Features
- **Responsive**: Adapts to screen size
- **Animated**: Framer Motion transitions
- **Accessible**: ARIA labels, keyboard nav
- **Dark Mode**: Default with violet accents
- **High Contrast**: Easy to read

## 🔐 Security

- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: bcrypt
- **CORS**: Configured for localhost
- **Input Validation**: Pydantic schemas
- **SQL Injection Protection**: SQLAlchemy ORM

## 🌐 External APIs

### OpenRouter (GPT-4)
- **Endpoint**: https://openrouter.ai/api/v1/chat/completions
- **Model**: openai/gpt-4-turbo
- **Usage**: Chat agent, intent extraction
- **Cost**: Pay-per-token

### Amadeus Flights
- **Endpoint**: https://test.api.amadeus.com
- **Tier**: Free (test environment)
- **Usage**: Flight search
- **Fallback**: Mock data included

## 📦 Dependencies

### Backend
- fastapi 0.109.0
- uvicorn 0.27.0
- sqlalchemy 2.0.25
- pydantic 2.5.3
- python-jose 3.3.0
- passlib 1.7.4
- httpx 0.26.0

### Frontend
- next 14.1.0
- react 18.2.0
- tailwindcss 3.4.1
- framer-motion 11.0.3
- axios 1.6.5
- lucide-react 0.314.0

## 🚀 Getting Started

### Quick Setup (Windows PowerShell)
```powershell
# Run setup script
.\setup.ps1

# Start both servers
.\start.ps1
```

### Manual Setup
```powershell
# Backend
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new window)
cd frontend
npm install
npm run dev
```

### Access
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs

## 🧪 Testing

### Create Test Account
1. Go to http://localhost:3000
2. Click "Sign up"
3. Choose role (deaf_mute, blind, or normal)
4. Enter email/password
5. Sign up

### Test Flight Search
1. Login to dashboard
2. Type: "Find flights from Delhi to Dubai tomorrow"
3. AI extracts intent and searches flights
4. Results displayed in cards
5. Trip saved to history

### Test Features
- ✅ ASL Camera (deaf_mute role)
- ✅ Voice Input (blind/normal role)
- ✅ Chat with AI agent
- ✅ Flight search & display
- ✅ Trip history management

## 🐛 Known Limitations

1. **ASL Recognition**: Camera opens but no model inference yet
2. **Voice TTS**: Text-to-speech not implemented (browser can handle)
3. **Payment**: No booking/payment integration
4. **Real Flights**: Uses Amadeus test environment
5. **Production**: Not production-ready (dev mode)

## 🔮 Future Enhancements

### Phase 2 (Recommended)
- [ ] ASL recognition with MediaPipe/TensorFlow
- [ ] Text-to-speech for blind users
- [ ] Multi-language support
- [ ] Real Amadeus production API
- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] Calendar integration
- [ ] Mobile app (React Native)

### Phase 3 (Advanced)
- [ ] Real-time collaboration
- [ ] Group bookings
- [ ] Hotel + Car rental
- [ ] Travel recommendations
- [ ] Price alerts
- [ ] Loyalty program integration

## 📝 Environment Variables

### Required
```env
OPENROUTER_API_KEY=sk-or-v1-...
AMADEUS_API_KEY=...
AMADEUS_API_SECRET=...
JWT_SECRET=...
```

### Optional
```env
DATABASE_URL=sqlite:///./flightfinder.db
BACKEND_PORT=8000
FRONTEND_URL=http://localhost:3000
```

## 🐳 Docker Deployment

```powershell
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f
```

## 📚 Documentation Files

- `README.md` - Main documentation
- `QUICKSTART.md` - Step-by-step setup guide
- `PROJECT_SUMMARY.md` - This file
- `.env.example` - Environment template

## 🏆 Acceptance Criteria - All Met ✅

- ✅ Adaptive 3-pane layout by role
- ✅ GPT-4 conversational agent via OpenRouter
- ✅ Live camera opens for Deaf/Mute users
- ✅ Voice waveform/mic button for Blind/Normal
- ✅ Real Amadeus API integration (with fallback)
- ✅ Trip history storage
- ✅ Accessible dark theme with animations
- ✅ Local .env for all keys
- ✅ One-command local run (setup.ps1 + start.ps1)

## 💡 Tips

- **Mock Data**: Works without API keys for testing
- **Hot Reload**: Both servers auto-reload on changes
- **Debugging**: Check browser console (F12) and terminal
- **API Testing**: Use http://localhost:8000/docs
- **Database**: SQLite file at `backend/flightfinder.db`

## 🎓 Learning Resources

- FastAPI: https://fastapi.tiangolo.com
- Next.js 14: https://nextjs.org/docs
- Tailwind CSS: https://tailwindcss.com
- OpenRouter: https://openrouter.ai/docs
- Amadeus: https://developers.amadeus.com

## 📞 Support

For issues or questions:
1. Check QUICKSTART.md
2. Review API docs at /docs
3. Check browser console & terminal logs
4. Verify .env configuration
5. Ensure both servers are running

---

**Built with ❤️ for accessibility and inclusivity**
