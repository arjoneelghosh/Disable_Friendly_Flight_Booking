from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import httpx
import json
from datetime import datetime, timedelta
from typing import List
from app.database import get_db
from app.models import User
from app.schemas import FlightSearchRequest, FlightSearchResponse, FlightOffer
from app.auth import get_current_user
from app.config import settings

router = APIRouter(prefix="/flights", tags=["flights"])

# Mock flight data for fallback
MOCK_FLIGHTS = [
    {
        "id": "MOCK001",
        "airline": "IndiGo",
        "price": 21500.00,
        "currency": "INR",
        "departure_time": "08:30",
        "arrival_time": "10:45",
        "duration": "3h 15m",
        "stops": 0
    },
    {
        "id": "MOCK002",
        "airline": "Air India",
        "price": 23800.00,
        "currency": "INR",
        "departure_time": "14:20",
        "arrival_time": "16:50",
        "duration": "3h 30m",
        "stops": 0
    },
    {
        "id": "MOCK003",
        "airline": "Emirates",
        "price": 28900.00,
        "currency": "INR",
        "departure_time": "22:15",
        "arrival_time": "00:30",
        "duration": "3h 15m",
        "stops": 0
    }
]

async def get_amadeus_token() -> str:
    """Get Amadeus API access token"""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://test.api.amadeus.com/v1/security/oauth2/token",
            data={
                "grant_type": "client_credentials",
                "client_id": settings.amadeus_api_key,
                "client_secret": settings.amadeus_api_secret
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        response.raise_for_status()
        return response.json()["access_token"]

async def search_amadeus_flights(
    origin: str,
    destination: str,
    depart_date: str,
    adults: int = 1
) -> List[FlightOffer]:
    """Search flights using Amadeus API"""
    try:
        token = await get_amadeus_token()
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                "https://test.api.amadeus.com/v2/shopping/flight-offers",
                params={
                    "originLocationCode": origin,
                    "destinationLocationCode": destination,
                    "departureDate": depart_date,
                    "adults": adults,
                    "max": 3
                },
                headers={"Authorization": f"Bearer {token}"}
            )
            response.raise_for_status()
            data = response.json()
            
            # Parse Amadeus response
            flights = []
            for offer in data.get("data", [])[:3]:
                itinerary = offer["itineraries"][0]
                segment = itinerary["segments"][0]
                
                flight = FlightOffer(
                    id=offer["id"],
                    airline=segment["carrierCode"],
                    price=float(offer["price"]["total"]),
                    currency=offer["price"]["currency"],
                    departure_time=segment["departure"]["at"].split("T")[1][:5],
                    arrival_time=segment["arrival"]["at"].split("T")[1][:5],
                    duration=itinerary["duration"].replace("PT", "").replace("H", "h ").replace("M", "m"),
                    stops=len(itinerary["segments"]) - 1
                )
                flights.append(flight)
            
            return flights
            
    except Exception as e:
        print(f"Amadeus API error: {e}")
        # Return mock data as fallback
        return [FlightOffer(**flight) for flight in MOCK_FLIGHTS]

@router.post("/search", response_model=FlightSearchResponse)
async def search_flights(
    request: FlightSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Search for flights using Amadeus API"""
    
    try:
        # Validate date format
        try:
            datetime.strptime(request.depart_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Invalid date format. Use YYYY-MM-DD"
            )
        
        # Search flights
        flights = await search_amadeus_flights(
            origin=request.origin.upper(),
            destination=request.destination.upper(),
            depart_date=request.depart_date,
            adults=request.adults
        )
        
        return FlightSearchResponse(
            flights=flights,
            count=len(flights)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error searching flights: {str(e)}"
        )

@router.get("/mock", response_model=FlightSearchResponse)
async def get_mock_flights(current_user: User = Depends(get_current_user)):
    """Get mock flight data for testing"""
    flights = [FlightOffer(**flight) for flight in MOCK_FLIGHTS]
    return FlightSearchResponse(flights=flights, count=len(flights))
