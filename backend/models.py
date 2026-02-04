from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v, _info=None):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")

class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    hashed_password: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    profile_picture: Optional[str] = None
    bio: Optional[str] = None
    
    # GoFundMe campaign fields
    has_campaign: bool = False
    campaign_title: Optional[str] = None
    campaign_description: Optional[str] = None
    campaign_goal: Optional[float] = None
    campaign_raised: float = 0.0
    campaign_active: bool = False

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_code: str
    new_password: str

class ResetCode(BaseModel):
    email: EmailStr
    code: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime


class StoryCreate(BaseModel):
    media_uri: List[str]  # Multiple media URIs (list of images/videos)
    media_type: str  # 'photo' or 'video' or 'mixed'
    privacy: str  # 'public', 'friends', 'private'
    duration: str  # '24hr', '48hr', '1week', '1month', '1year'
    budget: Optional[float] = None
    comment: Optional[str] = None

class Story(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user_id: str
    username: str
    media_uri: List[str]  # Multiple media URIs
    media_type: str
    privacy: str
    duration: str
    budget: Optional[float] = None
    comment: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime
    likes: List[str] = []
    comments: List[dict] = []
    donations: List[dict] = []
    view_once: bool = False
    viewed_by: List[str] = []

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class WalletTransaction(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user_id: str
    type: str  # 'ad_revenue', 'donation_received', 'donation_sent', 'transfer_in', 'transfer_out'
    amount: float
    from_user: Optional[str] = None
    to_user: Optional[str] = None
    description: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class ChatMessage(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    from_user: str
    to_user: str
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    read: bool = False

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class FriendRequest(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    from_user: str  # user_id (email)
    from_username: str
    to_user: str  # user_id (email)
    to_username: str
    status: str  # 'pending', 'accepted', 'rejected'
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class Friendship(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user1: str  # user_id (email) - alphabetically first
    user2: str  # user_id (email) - alphabetically second
    user1_username: str
    user2_username: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class PushToken(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user_id: str  # user email
    push_token: str
    device_type: str  # 'ios' or 'android'
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class Notification(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user_id: str  # recipient
    type: str  # 'friend_request', 'message', 'story_like', 'comment', etc.
    title: str
    body: str
    data: dict = {}
    read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class Favorite(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    user_id: str
    story_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class UserSettings(BaseModel):
    user_id: str
    account_private: bool = False
    notifications_enabled: bool = True
    two_factor_enabled: bool = False
    two_factor_secret: Optional[str] = None

