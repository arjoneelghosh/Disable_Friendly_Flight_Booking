from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import User
import logging

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Truncate password to 72 bytes for bcrypt
    return pwd_context.verify(plain_password[:72], hashed_password)

def get_password_hash(password: str) -> str:
    # Truncate password to 72 bytes for bcrypt
    return pwd_context.hash(password[:72])

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return encoded_jwt

def decode_token(token: str) -> dict:
    try:
        logger.debug(f"Decoding JWT token (first 20 chars): {token[:20]}...")
        logger.debug(f"Using secret (first 10 chars): {settings.jwt_secret[:10]}... with algorithm: {settings.jwt_algorithm}")
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        logger.info(f"Token decoded successfully. Payload: {payload}")
        return payload
    except JWTError as e:
        logger.error(f"JWT decode failed: {type(e).__name__}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    logger.debug("=" * 50)
    logger.debug("get_current_user called")
    
    token = credentials.credentials
    logger.debug(f"Token received (first 20 chars): {token[:20]}...")
    
    payload = decode_token(token)
    logger.debug(f"Payload decoded: {payload}")
    
    user_id_raw = payload.get("sub")
    logger.debug(f"user_id_raw = {user_id_raw}, type = {type(user_id_raw).__name__}")
    
    if user_id_raw is None:
        logger.error("user_id_raw is None - no 'sub' in token payload")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No user ID in token",
        )
    
    # Convert to int (JWT might return string)
    try:
        user_id = int(user_id_raw)
        logger.debug(f"user_id converted to int: {user_id}")
    except (ValueError, TypeError) as e:
        logger.error(f"Failed to convert user_id to int: {type(e).__name__}: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user ID in token",
        )
    
    logger.debug(f"Querying database for user with id={user_id}")
    user = db.query(User).filter(User.id == user_id).first()
    
    if user is None:
        logger.error(f"User with id={user_id} not found in database")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    
    logger.info(f"✓ Successfully authenticated user: {user.email} (id={user.id})")
    logger.debug("=" * 50)
    return user
