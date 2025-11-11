from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.models import User
from app.auth import get_current_user
from app.services.asl_service import get_asl_service
from typing import Optional

router = APIRouter(prefix="/asl", tags=["asl"])


class RecognizeRequest(BaseModel):
    image: str  # Base64 encoded image


class RecognizeResponse(BaseModel):
    letter: Optional[str]
    confidence: str
    annotated_image: Optional[str]  # Base64 encoded annotated image


@router.get("/camera")
async def camera_status(current_user: User = Depends(get_current_user)):
    """
    ASL Camera endpoint - check if feature is available
    """
    return {
        "status": "available",
        "message": "ASL camera feature is available for deaf/mute users.",
        "user_role": current_user.role
    }


@router.post("/recognize", response_model=RecognizeResponse)
async def recognize_gesture(
    request: RecognizeRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Recognize ASL gesture from camera frame
    
    Accepts base64 encoded image and returns recognized letter
    """
    try:
        asl_service = get_asl_service()
        letter, annotated_image = asl_service.recognize_gesture(request.image)
        
        # Encode annotated image back to base64
        annotated_base64 = None
        if annotated_image is not None:
            annotated_base64 = asl_service.encode_image_to_base64(annotated_image)
        
        return RecognizeResponse(
            letter=letter,
            confidence="high" if letter else "low",
            annotated_image=annotated_base64
        )
        
    except Exception as e:
        print(f"ASL Recognition error: {e}")
        raise HTTPException(status_code=500, detail=f"Recognition failed: {str(e)}")
