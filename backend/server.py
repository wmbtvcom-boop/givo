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
    """Create a new story with multiple media support"""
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
        "media_uri": story_data.media_uri,  # List of URIs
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
    story_dict["_id"] = str(result.inserted_id)
    
    return Story(**story_dict)

@api_router.get("/stories")
async def get_stories(authorization: str = Header(None)):
    """Get stories from friends only (respecting privacy settings)"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    now = datetime.utcnow()
    
    # Get user's friends list
    friendships = await db.friendships.find({
        "$or": [{"user1": user_id}, {"user2": user_id}]
    }).to_list(1000)
    
    # Extract friend IDs
    friend_ids = []
    for friendship in friendships:
        friend_id = friendship['user2'] if friendship['user1'] == user_id else friendship['user1']
        friend_ids.append(friend_id)
    
    # Get stories from friends and own stories
    stories = await db.stories.find({
        "$and": [
            {
                "$or": [
                    {"user_id": {"$in": friend_ids}, "privacy": {"$in": ["public", "friends"]}},
                    {"user_id": user_id}
                ]
            },
            {"expires_at": {"$gt": now}}
        ]
    }).sort("created_at", -1).to_list(100)
    
    # Convert ObjectId to string
    for story in stories:
        story['_id'] = str(story['_id'])
        # Ensure media_uri is always a list
        if not isinstance(story.get('media_uri'), list):
            story['media_uri'] = [story['media_uri']] if story.get('media_uri') else []
    
    return [Story(**story) for story in stories]

@api_router.get("/stories/public")
async def get_public_stories(authorization: str = Header(None)):
    """Get all public stories for Home feed"""
    current_user = await get_current_user(authorization, db)
    now = datetime.utcnow()
    
    # Get all public stories that haven't expired
    stories = await db.stories.find({
        "privacy": "public",
        "expires_at": {"$gt": now}
    }).sort("created_at", -1).to_list(100)
    
    # Convert ObjectId to string
    for story in stories:
        story['_id'] = str(story['_id'])
        # Ensure media_uri is always a list
        if not isinstance(story.get('media_uri'), list):
            story['media_uri'] = [story['media_uri']] if story.get('media_uri') else []
    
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

# ============================================
# WALLET ENDPOINTS
# ============================================

@api_router.get("/wallet/balance")
async def get_balance(authorization: str = Header(None)):
    """Get user wallet balance"""
    current_user = await get_current_user(authorization, db)
    
    # Calculate balance from transactions
    transactions = await db.wallet_transactions.find({"user_id": str(current_user.id)}).to_list(1000)
    
    balance = 0
    ad_revenue = 0
    donations = 0
    
    for tx in transactions:
        # Convert ObjectId to string
        tx['_id'] = str(tx['_id'])
        
        if tx['type'] in ['ad_revenue', 'donation_received', 'transfer_in']:
            balance += tx['amount']
            if tx['type'] == 'ad_revenue':
                ad_revenue += tx['amount']
            elif tx['type'] == 'donation_received':
                donations += tx['amount']
        elif tx['type'] in ['donation_sent', 'transfer_out']:
            balance -= tx['amount']
    
    return {
        "balance": balance,
        "ad_revenue": ad_revenue,
        "donations": donations,
        "transactions": transactions
    }

@api_router.post("/wallet/ad-session")
async def complete_ad_session(authorization: str = Header(None)):
    """Complete 1-hour ad session and credit earnings"""
    current_user = await get_current_user(authorization, db)
    
    # $10 total, 50% to user, 50% to admin
    user_earnings = 5.0
    
    transaction = {
        "user_id": str(current_user.id),
        "type": "ad_revenue",
        "amount": user_earnings,
        "description": "1-hour ad session completed",
        "created_at": datetime.utcnow()
    }
    
    await db.wallet_transactions.insert_one(transaction)
    
    return {"message": "Ad session complete", "earned": user_earnings}

# ============================================
# CHAT ENDPOINTS  
# ============================================

@api_router.get("/chat/conversations")
async def get_conversations(authorization: str = Header(None)):
    """Get user's chat conversations"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Get unique conversation partners
    messages = await db.chat_messages.find({
        "$or": [{"from_user": user_id}, {"to_user": user_id}]
    }).sort("timestamp", -1).to_list(1000)
    
    conversations = {}
    for msg in messages:
        # Convert ObjectId to string
        msg['_id'] = str(msg['_id'])
        other_user = msg['to_user'] if msg['from_user'] == user_id else msg['from_user']
        if other_user not in conversations:
            conversations[other_user] = msg
    
    return list(conversations.values())



@api_router.post("/stories/{story_id}/view")
async def view_story(story_id: str, authorization: str = Header(None)):
    """Mark story as viewed by current user"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Add user to viewed_by array if not already there
    await db.stories.update_one(
        {"_id": ObjectId(story_id)},
        {"$addToSet": {"viewed_by": user_id}}
    )
    
    return {"message": "Story viewed"}

@api_router.delete("/stories/{story_id}")
async def delete_story(story_id: str, authorization: str = Header(None)):
    """Delete a story (only owner can delete)"""
    current_user = await get_current_user(authorization, db)
    
    # Find story
    story = await db.stories.find_one({"_id": ObjectId(story_id)})
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
    
    # Verify ownership
    if story["user_id"] != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to delete this story")
    
    # Delete story
    await db.stories.delete_one({"_id": ObjectId(story_id)})
    
    return {"message": "Story deleted successfully"}

@api_router.get("/chat/messages/{other_user_id}")
async def get_messages(other_user_id: str, authorization: str = Header(None)):
    """Get messages with specific user"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    messages = await db.chat_messages.find({
        "$or": [
            {"from_user": user_id, "to_user": other_user_id},
            {"from_user": other_user_id, "to_user": user_id}
        ]
    }).sort("timestamp", 1).to_list(1000)
    
    # Convert ObjectId to string
    for msg in messages:
        msg['_id'] = str(msg['_id'])
    
    return messages

@api_router.post("/chat/send")
async def send_message(message_data: dict, authorization: str = Header(None)):
    """Send a chat message"""
    current_user = await get_current_user(authorization, db)
    
    message = {
        "from_user": str(current_user.id),
        "to_user": message_data.get("to_user"),
        "message": message_data.get("message"),
        "timestamp": datetime.utcnow(),
        "read": False
    }
    
    await db.chat_messages.insert_one(message)
    
    return {"message": "Message sent"}


# ============================================
# FRIEND ENDPOINTS
# ============================================

@api_router.post("/friends/request")
async def send_friend_request(request_data: dict, authorization: str = Header(None)):
    """Send friend request (Love) - Accepts both ObjectId and email"""
    current_user = await get_current_user(authorization, db)
    to_user_id_or_email = request_data.get("to_user")
    
    # Try to find user by ObjectId first, then by email
    to_user = None
    if ObjectId.is_valid(to_user_id_or_email):
        to_user = await db.users.find_one({"_id": ObjectId(to_user_id_or_email)})
    if not to_user:
        to_user = await db.users.find_one({"email": to_user_id_or_email})
    
    if not to_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    to_user_id = str(to_user["_id"])
    to_user_email = to_user["email"]
    
    # Check if trying to add yourself
    if to_user_id == str(current_user.id):
        raise HTTPException(status_code=400, detail="Cannot send friend request to yourself")
    
    # Check if already friends (use user IDs not emails)
    user1, user2 = sorted([str(current_user.id), to_user_id])
    friendship = await db.friendships.find_one({"user1": user1, "user2": user2})
    if friendship:
        raise HTTPException(status_code=400, detail="Already friends")
    
    # Check if request already exists
    existing_request = await db.friend_requests.find_one({
        "from_user": str(current_user.id),
        "to_user": to_user_id,
        "status": "pending"
    })
    if existing_request:
        raise HTTPException(status_code=400, detail="Friend request already sent")
    
    # Check if there's a reverse request (they sent you a request)
    reverse_request = await db.friend_requests.find_one({


# ============================================
# FAVORITE ENDPOINTS
# ============================================

@api_router.post("/favorites/{story_id}")
async def toggle_favorite(story_id: str, authorization: str = Header(None)):
    """Toggle favorite on a story"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Check if already favorited
    existing = await db.favorites.find_one({
        "user_id": user_id,
        "story_id": story_id
    })
    
    if existing:
        # Remove favorite
        await db.favorites.delete_one({"_id": existing["_id"]})
        return {"message": "Removed from favorites", "favorited": False}
    else:
        # Add favorite
        favorite = {
            "user_id": user_id,
            "story_id": story_id,
            "created_at": datetime.utcnow()
        }
        await db.favorites.insert_one(favorite)
        return {"message": "Added to favorites", "favorited": True}

@api_router.get("/favorites")
async def get_favorites(authorization: str = Header(None)):
    """Get user's favorited stories"""
    current_user = await get_current_user(authorization, db)
    
    favorites = await db.favorites.find({
        "user_id": str(current_user.id)
    }).to_list(1000)
    
    # Get full story details
    story_ids = [ObjectId(f["story_id"]) for f in favorites]
    stories = await db.stories.find({
        "_id": {"$in": story_ids}
    }).to_list(1000)
    
    for story in stories:
        story['_id'] = str(story['_id'])
        if not isinstance(story.get('media_uri'), list):
            story['media_uri'] = [story['media_uri']] if story.get('media_uri') else []
    
    return [Story(**story) for story in stories]

@api_router.get("/favorites/check/{story_id}")
async def check_favorite(story_id: str, authorization: str = Header(None)):
    """Check if story is favorited"""
    current_user = await get_current_user(authorization, db)
    
    favorite = await db.favorites.find_one({
        "user_id": str(current_user.id),
        "story_id": story_id
    })
    
    return {"favorited": favorite is not None}

# ============================================
# USER PROFILE ENDPOINTS
# ============================================

@api_router.put("/user/profile")
async def update_profile(profile_data: dict, authorization: str = Header(None)):
    """Update user profile (username, bio, profile picture)"""
    current_user = await get_current_user(authorization, db)
    
    update_fields = {}
    if "username" in profile_data:
        # Check if username is taken
        existing = await db.users.find_one({
            "username": profile_data["username"],
            "_id": {"$ne": current_user.id}
        })
        if existing:
            raise HTTPException(status_code=400, detail="Username already taken")
        update_fields["username"] = profile_data["username"]
    
    if "bio" in profile_data:
        update_fields["bio"] = profile_data["bio"]
    
    if "profile_picture" in profile_data:
        update_fields["profile_picture"] = profile_data["profile_picture"]
    
    if "full_name" in profile_data:
        update_fields["full_name"] = profile_data["full_name"]
    
    if update_fields:
        await db.users.update_one(
            {"_id": current_user.id},
            {"$set": update_fields}
        )
    
    return {"message": "Profile updated successfully"}

@api_router.post("/user/change-password")
async def change_password(password_data: dict, authorization: str = Header(None)):
    """Change user password"""
    current_user = await get_current_user(authorization, db)
    
    old_password = password_data.get("old_password")
    new_password = password_data.get("new_password")
    
    # Verify old password
    user = await db.users.find_one({"_id": current_user.id})
    if not verify_password(old_password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Old password is incorrect")
    
    # Update password
    hashed_password = get_password_hash(new_password)
    await db.users.update_one(
        {"_id": current_user.id},
        {"$set": {"hashed_password": hashed_password}}
    )
    
    return {"message": "Password changed successfully"}

@api_router.get("/user/stats")
async def get_user_stats(authorization: str = Header(None)):
    """Get user statistics (stories, friends, likes)"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Count stories
    story_count = await db.stories.count_documents({"user_id": user_id})
    
    # Count friends
    friend_count = await db.friendships.count_documents({
        "$or": [{"user1": user_id}, {"user2": user_id}]
    })
    
    # Count total likes received
    stories = await db.stories.find({"user_id": user_id}).to_list(1000)
    total_likes = sum(len(story.get("likes", [])) for story in stories)
    
    return {
        "story_count": story_count,
        "friend_count": friend_count,
        "total_likes": total_likes
    }

@api_router.get("/user/my-stories")
async def get_my_stories(authorization: str = Header(None)):
    """Get current user's all stories"""
    current_user = await get_current_user(authorization, db)
    
    stories = await db.stories.find({
        "user_id": str(current_user.id)
    }).sort("created_at", -1).to_list(1000)
    
    for story in stories:
        story['_id'] = str(story['_id'])
        if not isinstance(story.get('media_uri'), list):
            story['media_uri'] = [story['media_uri']] if story.get('media_uri') else []
    
    return [Story(**story) for story in stories]

        "from_user": to_user_id,
        "to_user": str(current_user.id),
        "status": "pending"
    })
    if reverse_request:
        # Auto-accept if they sent you a request
        await db.friend_requests.update_one(
            {"_id": reverse_request["_id"]},
            {"$set": {"status": "accepted"}}
        )
        
        # Create friendship
        friendship_data = {
            "user1": user1,
            "user2": user2,
            "user1_username": current_user.username if user1 == str(current_user.id) else to_user["username"],
            "user2_username": to_user["username"] if user2 == to_user_id else current_user.username,
            "created_at": datetime.utcnow()
        }
        await db.friendships.insert_one(friendship_data)
        
        return {"message": "Became friends!", "status": "accepted"}
    
    # Create new request
    friend_request = {
        "from_user": str(current_user.id),
        "from_username": current_user.username,
        "to_user": to_user_id,
        "to_username": to_user["username"],
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    
    await db.friend_requests.insert_one(friend_request)
    
    # Send push notification
    await send_push_notification(
        to_user_email,
        "Yeni Arkadaşlık İsteği! 💜",
        f"@{current_user.username} seni arkadaş olarak eklemek istiyor",
        {"type": "friend_request", "from_user": str(current_user.id), "from_username": current_user.username}
    )
    
    return {"message": "Friend request sent"}

@api_router.post("/friends/accept/{request_id}")
async def accept_friend_request(request_id: str, authorization: str = Header(None)):
    """Accept friend request"""
    current_user = await get_current_user(authorization, db)
    
    # Find request
    friend_request = await db.friend_requests.find_one({
        "_id": ObjectId(request_id),
        "to_user": str(current_user.id),
        "status": "pending"
    })
    
    if not friend_request:
        raise HTTPException(status_code=404, detail="Friend request not found")
    
    # Update request status
    await db.friend_requests.update_one(
        {"_id": ObjectId(request_id)},
        {"$set": {"status": "accepted"}}
    )
    
    # Create friendship
    user1, user2 = sorted([friend_request["from_user"], str(current_user.id)])
    friendship_data = {
        "user1": user1,
        "user2": user2,
        "user1_username": friend_request["from_username"] if user1 == friend_request["from_user"] else current_user.username,
        "user2_username": current_user.username if user2 == str(current_user.id) else friend_request["from_username"],
        "created_at": datetime.utcnow()
    }
    await db.friendships.insert_one(friendship_data)
    
    return {"message": "Friend request accepted"}

@api_router.post("/friends/reject/{request_id}")
async def reject_friend_request(request_id: str, authorization: str = Header(None)):
    """Reject friend request"""
    current_user = await get_current_user(authorization, db)
    
    # Update request status
    result = await db.friend_requests.update_one(
        {
            "_id": ObjectId(request_id),
            "to_user": str(current_user.id),
            "status": "pending"
        },
        {"$set": {"status": "rejected"}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Friend request not found")
    
    return {"message": "Friend request rejected"}

@api_router.delete("/friends/remove/{friend_id}")
async def remove_friend(friend_id: str, authorization: str = Header(None)):
    """Remove friend (Unlove)"""
    current_user = await get_current_user(authorization, db)
    
    user1, user2 = sorted([str(current_user.id), friend_id])
    
    result = await db.friendships.delete_one({"user1": user1, "user2": user2})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Friendship not found")
    
    return {"message": "Friend removed"}

@api_router.get("/friends/list")
async def get_friends(authorization: str = Header(None)):
    """Get all friends"""
    current_user = await get_current_user(authorization, db)
    user_id = str(current_user.id)
    
    # Find all friendships
    friendships = await db.friendships.find({
        "$or": [{"user1": user_id}, {"user2": user_id}]
    }).to_list(1000)
    
    friends = []
    for friendship in friendships:
        friendship['_id'] = str(friendship['_id'])
        friend_id = friendship['user2'] if friendship['user1'] == user_id else friendship['user1']
        friend_username = friendship['user2_username'] if friendship['user1'] == user_id else friendship['user1_username']
        
        friends.append({
            "user_id": friend_id,
            "username": friend_username,
            "since": friendship['created_at']
        })
    
    return friends

@api_router.get("/friends/requests")
async def get_friend_requests(authorization: str = Header(None)):
    """Get pending friend requests"""
    current_user = await get_current_user(authorization, db)
    
    # Get requests sent to me
    requests = await db.friend_requests.find({
        "to_user": str(current_user.id),
        "status": "pending"
    }).to_list(100)
    
    for req in requests:
        req['_id'] = str(req['_id'])
    
    return requests

@api_router.get("/friends/status/{user_id}")
async def get_friendship_status(user_id: str, authorization: str = Header(None)):
    """Check friendship status with a user"""
    current_user = await get_current_user(authorization, db)
    
    # Check if friends
    user1, user2 = sorted([str(current_user.id), user_id])
    friendship = await db.friendships.find_one({"user1": user1, "user2": user2})
    
    if friendship:
        return {"status": "friends"}
    
    # Check if request sent by me
    my_request = await db.friend_requests.find_one({
        "from_user": str(current_user.id),
        "to_user": user_id,
        "status": "pending"
    })
    
    if my_request:
        return {"status": "request_sent"}
    
    # Check if request sent to me
    their_request = await db.friend_requests.find_one({
        "from_user": user_id,
        "to_user": str(current_user.id),
        "status": "pending"
    })
    
    if their_request:
        return {"status": "request_received", "request_id": str(their_request["_id"])}
    
    return {"status": "not_friends"}


# ============================================
# NOTIFICATION ENDPOINTS
# ============================================

@api_router.post("/notifications/register-token")
async def register_push_token(token_data: dict, authorization: str = Header(None)):
    """Register push notification token"""
    current_user = await get_current_user(authorization, db)
    
    push_token = token_data.get("push_token")
    device_type = token_data.get("device_type", "unknown")
    
    # Update or create push token
    await db.push_tokens.update_one(
        {"user_id": str(current_user.id)},
        {
            "$set": {
                "push_token": push_token,
                "device_type": device_type,
                "updated_at": datetime.utcnow()
            },
            "$setOnInsert": {
                "user_id": str(current_user.id),
                "created_at": datetime.utcnow()
            }
        },
        upsert=True
    )
    
    return {"message": "Push token registered"}

@api_router.get("/notifications/list")
async def get_notifications(authorization: str = Header(None)):
    """Get user notifications"""
    current_user = await get_current_user(authorization, db)
    
    notifications = await db.notifications.find({
        "user_id": str(current_user.id)
    }).sort("created_at", -1).limit(50).to_list(50)
    
    for notif in notifications:
        notif['_id'] = str(notif['_id'])
    
    return notifications

@api_router.post("/notifications/mark-read/{notification_id}")
async def mark_notification_read(notification_id: str, authorization: str = Header(None)):
    """Mark notification as read"""
    current_user = await get_current_user(authorization, db)
    
    await db.notifications.update_one(
        {
            "_id": ObjectId(notification_id),
            "user_id": str(current_user.id)
        },
        {"$set": {"read": True}}
    )
    
    return {"message": "Notification marked as read"}

@api_router.post("/notifications/mark-all-read")
async def mark_all_notifications_read(authorization: str = Header(None)):
    """Mark all notifications as read"""
    current_user = await get_current_user(authorization, db)
    
    await db.notifications.update_many(
        {"user_id": str(current_user.id), "read": False},
        {"$set": {"read": True}}
    )
    
    return {"message": "All notifications marked as read"}

async def send_push_notification(user_id: str, title: str, body: str, data: dict = {}):
    """Helper function to send push notification"""
    try:
        # Save notification to database
        notification = {
            "user_id": user_id,
            "type": data.get("type", "general"),
            "title": title,
            "body": body,
            "data": data,
            "read": False,
            "created_at": datetime.utcnow()
        }
        await db.notifications.insert_one(notification)
        
        # Get user's push token
        push_token_doc = await db.push_tokens.find_one({"user_id": user_id})
        
        if push_token_doc and push_token_doc.get("push_token"):
            # In production, send via Expo Push API
            # For now, just log it
            logger.info(f"Push notification to {user_id}: {title} - {body}")
            # TODO: Implement actual push sending via Expo Push API
            # This requires expo-server-sdk-python or HTTP requests to Expo
            
    except Exception as e:
        logger.error(f"Error sending push notification: {e}")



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
