# FlightFinder AI - Accessible Flight Booking System

AI-powered flight booking system with adaptive UI for Deaf, Blind, Mute, and Normal users.

## Features

- 🎯 **Role-Adaptive UI**: Customized interface for different accessibility needs
- 🤖 **GPT-4.1 Agent**: Powered by OpenRouter for intelligent flight searches
- ✈️ **Amadeus Integration**: Real-time flight search using Amadeus API
- 📸 **ASL Camera**: Simplified webcam integration for deaf/mute users
- 🎤 **Voice Input**: Voice-to-text for blind users
- 📊 **Trip History**: Persistent storage of all searches and bookings
- 🎨 **Dark Theme**: Modern violet-themed UI with accessibility features

## Architecture

### Frontend
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS + ShadCN UI
- **Animations**: Framer Motion
- **Accessibility**: ARIA tags, keyboard navigation, high contrast

### Backend
- **Framework**: FastAPI
- **AI**: GPT-4.1 via OpenRouter
- **Flight API**: Amadeus (free tier)
- **Database**: SQLite (dev) / PostgreSQL (prod)
- **Auth**: JWT-based authentication

## Quick Start

### Prerequisites
- Python 3.9+
- Node.js 18+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
.\venv\Scripts\activate  # Windows
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Copy and configure environment variables:
```bash
cp ..\.env.example .env
# Edit .env with your API keys
```

5. Run database migrations:
```bash
alembic upgrade head
```

6. Start the server:
```bash
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Open browser at `http://localhost:3000`

## Environment Variables

See `.env.example` for required environment variables.

### Getting API Keys

1. **OpenRouter**: Sign up at https://openrouter.ai
2. **Amadeus**: Register for free tier at https://developers.amadeus.com

## User Roles

- **Deaf/Mute**: ASL camera + text chat (20-40-40 layout)
- **Blind**: Voice input + text-to-speech (40-20-40 layout)
- **Normal**: Text chat + optional voice (40-20-40 layout)

## Database Schema

### Users
- id, email, password_hash, role, created_at

### Trips
- id, user_id, origin, destination, depart_date, details(JSON), created_at

## API Endpoints

### Authentication
- `POST /auth/signup` - Create new user
- `POST /auth/login` - Login user

### Chat
- `POST /chat` - Send message to GPT-4.1 agent

### Flights
- `POST /flights/search` - Search flights via Amadeus

### Trips
- `GET /trips` - Get user trip history
- `POST /trips` - Save new trip
- `DELETE /trips/{id}` - Delete trip

### ASL
- `GET /asl/camera` - Camera status endpoint

## Tech Stack

### Frontend
- Next.js 14
- React 18
- Tailwind CSS
- ShadCN UI
- Framer Motion
- Axios

### Backend
- FastAPI
- SQLAlchemy
- Alembic
- Pydantic
- python-jose (JWT)
- bcrypt
- httpx

## License

MIT
