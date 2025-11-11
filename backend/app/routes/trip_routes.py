from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User, Trip
from app.schemas import TripCreate, TripResponse
from app.auth import get_current_user

router = APIRouter(prefix="/trips", tags=["trips"])

@router.get("", response_model=List[TripResponse])
async def get_trips(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50
):
    """Get user's trip history"""
    trips = db.query(Trip).filter(
        Trip.user_id == current_user.id
    ).order_by(Trip.created_at.desc()).limit(limit).all()
    
    return [TripResponse.model_validate(trip) for trip in trips]

@router.post("", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
async def create_trip(
    trip_data: TripCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Save a new trip to history"""
    new_trip = Trip(
        user_id=current_user.id,
        origin=trip_data.origin,
        destination=trip_data.destination,
        depart_date=trip_data.depart_date,
        details=trip_data.details,
        query=trip_data.query
    )
    
    db.add(new_trip)
    db.commit()
    db.refresh(new_trip)
    
    return TripResponse.model_validate(new_trip)

@router.get("/{trip_id}", response_model=TripResponse)
async def get_trip(
    trip_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific trip"""
    trip = db.query(Trip).filter(
        Trip.id == trip_id,
        Trip.user_id == current_user.id
    ).first()
    
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip not found"
        )
    
    return TripResponse.model_validate(trip)

@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trip(
    trip_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a trip from history"""
    trip = db.query(Trip).filter(
        Trip.id == trip_id,
        Trip.user_id == current_user.id
    ).first()
    
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip not found"
        )
    
    db.delete(trip)
    db.commit()
    
    return None
