from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from datetime import datetime, timedelta
import random
import string
from bson import ObjectId

from models import (
    User, UserCreate, UserLogin, Token, 
    ForgotPasswordRequest, ResetPasswordRequest, ResetCode,
    Story, StoryCreate
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============================================
# AUTH ENDPOINTS
# ============================================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    """Register a new user"""
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    existing_username = await db.users.find_one({"username": user_data.username})
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    user_dict.pop("password")
    user_dict["hashed_password"] = hashed_password
    user_dict["created_at"] = datetime.utcnow()
    user_dict["has_campaign"] = False
    user_dict["campaign_raised"] = 0.0
    user_dict["campaign_active"] = False
    
    result = await db.users.insert_one(user_dict)
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user_data.email}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    """Login user"""
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": credentials.email}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/auth/me", response_model=User)
async def get_me(authorization: str = Header(None)):
    """Get current user info"""
    current_user = await get_current_user(authorization, db)
    return current_user

@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """Send password reset code"""
    user = await db.users.find_one({"email": request.email})
    if not user:
        # Don't reveal if email exists
        return {"message": "If email exists, reset code has been sent"}
    
    # Generate 6-digit code
    reset_code = ''.join(random.choices(string.digits, k=6))
    
    # Store reset code (expires in 15 minutes)
    reset_data = {
        "email": request.email,
        "code": reset_code,
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(minutes=15)
    }
    
    await db.reset_codes.delete_many({"email": request.email})  # Remove old codes
    await db.reset_codes.insert_one(reset_data)
    
    # TODO: Send email with reset code
    # For now, just log it (in production, use email service)
    logger.info(f"Password reset code for {request.email}: {reset_code}")
    
    return {"message": "If email exists, reset code has been sent", "code": reset_code}

@api_router.post("/auth/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Reset password with code"""
    reset_code_doc = await db.reset_codes.find_one({
        "email": request.email,
        "code": request.reset_code
    })
    
    if not reset_code_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reset code"
        )
    
    # Check if code expired
    if reset_code_doc["expires_at"] < datetime.utcnow():
        await db.reset_codes.delete_one({"_id": reset_code_doc["_id"]})
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset code has expired"
        )
    
    # Update password
    hashed_password = get_password_hash(request.new_password)
    await db.users.update_one(
        {"email": request.email},
        {"$set": {"hashed_password": hashed_password}}
    )
    
    # Delete used reset code
    await db.reset_codes.delete_one({"_id": reset_code_doc["_id"]})
    
    return {"message": "Password reset successful"}

# ============================================
# STORY ENDPOINTS
# ============================================

@api_router.post("/stories", response_model=Story)
async def create_story(
    story_data: StoryCreate,
    authorization: str = Header(None)
):
    """Create a new story"""
    current_user = await get_current_user(authorization, db)
    # Calculate expiry date based on duration
    duration_map = {
        '24hr': timedelta(hours=24),
        '1week': timedelta(weeks=1),
        '1month': timedelta(days=30),
        '1year': timedelta(days=365)
    }
    
    expires_at = datetime.utcnow() + duration_map.get(story_data.duration, timedelta(hours=24))
    
    story_dict = {
        "user_id": str(current_user.id),
        "username": current_user.username,
        "media_uri": story_data.media_uri,
        "media_type": story_data.media_type,
        "privacy": story_data.privacy,
        "duration": story_data.duration,
        "budget": story_data.budget,
        "comment": story_data.comment,
        "created_at": datetime.utcnow(),
        "expires_at": expires_at,
        "likes": [],
        "comments": [],
        "donations": [],
        "view_once": False,
        "viewed_by": []
    }
    
    result = await db.stories.insert_one(story_dict)
    story_dict["_id"] = result.inserted_id
    
    return Story(**story_dict)

@api_router.get("/stories")
async def get_stories(authorization: str = Header(None)):
    """Get all stories (respecting privacy settings)"""
    current_user = await get_current_user(authorization, db)
    now = datetime.utcnow()
    
    # Get public stories and user's own stories
    stories = await db.stories.find({
        "$or": [
            {"privacy": "public", "expires_at": {"$gt": now}},
            {"user_id": str(current_user.id), "expires_at": {"$gt": now}}
        ]
    }).sort("created_at", -1).to_list(100)
    
    # Fix array media_uri to string
    for story in stories:
        if isinstance(story.get('media_uri'), list):
            story['media_uri'] = story['media_uri'][0] if len(story['media_uri']) > 0 else ""
    
    return [Story(**story) for story in stories]

@api_router.post("/stories/{story_id}/like")
async def like_story(story_id: str, authorization: str = Header(None)):
    """Like a story"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Check if already liked
    story = await db.stories.find_one({"_id": ObjectId(story_id)})
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
    
    if user_id in story.get("likes", []):
        # Unlike
        await db.stories.update_one(
            {"_id": ObjectId(story_id)},
            {"$pull": {"likes": user_id}}
        )
        return {"message": "Unliked"}
    else:
        # Like
        await db.stories.update_one(
            {"_id": ObjectId(story_id)},
            {"$addToSet": {"likes": user_id}}
        )
        return {"message": "Liked"}

@api_router.post("/stories/{story_id}/comment")
async def comment_story(
    story_id: str, 
    comment_text: dict,
    authorization: str = Header(None)
):
    """Add comment to story"""
    current_user = await get_current_user(authorization, db)
    
    comment = {
        "user_id": str(current_user.id),
        "username": current_user.username,
        "text": comment_text.get("text", ""),
        "created_at": datetime.utcnow()
    }
    
    await db.stories.update_one(
        {"_id": ObjectId(story_id)},
        {"$push": {"comments": comment}}
    )
    
    return {"message": "Comment added"}

@api_router.post("/stories/{story_id}/donate")
async def donate_to_story(
    story_id: str,
    donation: dict,
    authorization: str = Header(None)
):
    """Donate to story campaign"""
    current_user = await get_current_user(authorization, db)
    
    donation_record = {
        "user_id": str(current_user.id),
        "username": current_user.username,
        "amount": donation.get("amount", 0),
        "created_at": datetime.utcnow()
    }
    
    await db.stories.update_one(
        {"_id": ObjectId(story_id)},
        {"$push": {"donations": donation_record}}
    )
    
    return {"message": "Donation successful"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
