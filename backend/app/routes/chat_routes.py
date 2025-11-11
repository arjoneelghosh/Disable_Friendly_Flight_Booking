from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import httpx
from app.database import get_db
from app.models import User
from app.schemas import ChatRequest, ChatResponse
from app.auth import get_current_user
from app.config import settings

router = APIRouter(prefix="/chat", tags=["chat"])

def get_system_prompt(role: str) -> str:
    """Generate role-adaptive system prompt"""
    base_prompt = """You are FlightFinder AI, a helpful travel assistant helping users search and book flights.

Your primary task is to extract flight search information from user messages and provide helpful responses.

"""
    
    role_specific = {
        "deaf_mute": """User Communication Style: This user is deaf/mute and communicates via text or ASL.
- Use SHORT, CLEAR sentences
- Avoid unnecessary detail
- Be direct and concise
- Use simple language
""",
        "blind": """User Communication Style: This user is blind and uses voice-to-text and text-to-speech.
- Describe any visual information verbally
- Use conversational, speech-like responses
- Avoid special characters or formatting
- Be clear about actions and results
""",
        "normal": """User Communication Style: Standard user.
- Use natural, conversational tone
- Provide helpful details
- Be friendly and professional
"""
    }
    
    extraction_prompt = """
When analyzing user messages:

1. If the user wants to search for flights, extract:
   - origin: departure airport/city code (e.g., "DEL", "JFK")
   - destination: arrival airport/city code
   - date: departure date (format: YYYY-MM-DD)

2. If the user wants to book a specific flight, look for:
   - Confirmation language: "book this", "I'll take it", "book flight", "confirm"
   - Flight details mentioned previously in conversation
   
3. If the user asks about "my trips" or "trip history":
   - Intent: VIEW_TRIPS
   
4. If the user wants to start a "new trip":
   - Intent: NEW_SEARCH

5. Response format:
   - If flight search intent detected, include: FLIGHT_SEARCH::{origin},{destination},{date}
   - If booking intent detected, include: BOOK_FLIGHT
   - If view trips intent detected, include: VIEW_TRIPS
   - If new search intent detected, include: NEW_SEARCH
   - Then provide a natural response

6. Handle incomplete information:
   - Ask for missing details (origin, destination, or date)
   - Be helpful in clarifying

Examples:
User: "Find flights from Delhi to Dubai tomorrow"
Response: "FLIGHT_SEARCH::DEL,DXB,2025-10-30\nI'll search for flights from Delhi to Dubai for tomorrow."

User: "Book the first one"
Response: "BOOK_FLIGHT\nGreat! I'll book that flight for you. Please confirm your booking details."

User: "Show me my trips"
Response: "VIEW_TRIPS\nLet me show you your trip history."

User: "I want a new trip"
Response: "NEW_SEARCH\nSure! Where would you like to travel to?"

Always be helpful, accurate, and adaptive to the user's needs. Remember context from previous messages.
"""
    
    return base_prompt + role_specific.get(role, role_specific["normal"]) + extraction_prompt

@router.post("", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Send message to GPT-4.1 via OpenRouter"""
    
    # Use user's role if not specified in request  
    role = str(request.role) if request.role else str(current_user.role)
    
    # Prepare OpenRouter request
    headers = {
        "Authorization": f"Bearer {settings.openrouter_api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": settings.frontend_url,
        "X-Title": "FlightFinderAI"
    }
    
    system_prompt = get_system_prompt(role)
    
    # Build messages with conversation history
    messages = [{"role": "system", "content": system_prompt}]
    
    # Add conversation history (last 10 messages for context)
    if request.conversation_history:
        history_messages = request.conversation_history[-10:]  # Keep last 10 for context
        for msg in history_messages:
            messages.append({"role": msg.role, "content": msg.content})
    
    # Add current message
    messages.append({"role": "user", "content": request.message})
    
    payload = {
        "model": "openai/gpt-4-turbo",
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 800  # Increased for longer conversations
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                json=payload,
                headers=headers
            )
            response.raise_for_status()
            result = response.json()
            
            # Extract response
            ai_response = result["choices"][0]["message"]["content"]
            
            # Check for intents
            intent = None
            extracted_data = None
            
            if "FLIGHT_SEARCH::" in ai_response:
                try:
                    # Extract the search parameters
                    search_line = [line for line in ai_response.split("\n") if "FLIGHT_SEARCH::" in line][0]
                    params = search_line.split("FLIGHT_SEARCH::")[1].strip()
                    origin, destination, date = params.split(",")
                    
                    intent = "search"
                    extracted_data = {
                        "origin": origin.strip(),
                        "destination": destination.strip(),
                        "date": date.strip()
                    }
                    
                    # Remove the search marker from response
                    ai_response = "\n".join([line for line in ai_response.split("\n") if "FLIGHT_SEARCH::" not in line]).strip()
                except Exception as e:
                    print(f"Error extracting flight data: {e}")
            
            elif "BOOK_FLIGHT" in ai_response:
                intent = "book"
                ai_response = ai_response.replace("BOOK_FLIGHT", "").strip()
            
            elif "VIEW_TRIPS" in ai_response:
                intent = "view_trips"
                ai_response = ai_response.replace("VIEW_TRIPS", "").strip()
            
            elif "NEW_SEARCH" in ai_response:
                intent = "new_search"
                ai_response = ai_response.replace("NEW_SEARCH", "").strip()
            
            return ChatResponse(
                response=ai_response,
                intent=intent,
                extracted_data=extracted_data
            )
            
    except httpx.HTTPError as e:
        print(f"OpenRouter API Error: {e}")
        # Fallback response
        return ChatResponse(
            response=f"I received your message: '{request.message}'. However, I'm having trouble connecting to my AI backend. Please try asking about flights like: 'Find flights from DEL to DXB on 2025-10-30'",
            intent=None,
            extracted_data=None
        )
    except Exception as e:
        print(f"Unexpected error in chat: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
