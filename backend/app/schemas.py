from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# User schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: str  # deaf_mute, blind, normal

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Chat schemas
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    role: str = "normal"
    conversation_history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    response: str
    intent: Optional[str] = None
    extracted_data: Optional[Dict[str, str]] = None

# Flight schemas
class FlightSearchRequest(BaseModel):
    origin: str
    destination: str
    depart_date: str
    adults: int = 1

class FlightOffer(BaseModel):
    id: str
    airline: str
    price: float
    currency: str
    departure_time: str
    arrival_time: str
    duration: str
    stops: int

class FlightSearchResponse(BaseModel):
    flights: List[FlightOffer]
    count: int

# Trip schemas
class TripCreate(BaseModel):
    origin: str
    destination: str
    depart_date: str
    details: Optional[Dict[str, Any]] = None
    query: Optional[str] = None

class TripResponse(BaseModel):
    id: int
    user_id: int
    origin: str
    destination: str
    depart_date: str
    details: Optional[Dict[str, Any]]
    query: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True
