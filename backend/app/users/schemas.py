from pydantic import BaseModel, EmailStr
from typing import Optional

class NotificationPreferences(BaseModel):
    email: bool = True
    sms: bool = True
    in_app: bool = True

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    timezone: Optional[str] = None
    avatar_url: Optional[str] = None
    notification_prefs: Optional[NotificationPreferences] = None

class UserOut(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    phone_number: Optional[str] = ""
    timezone: Optional[str] = "UTC"
    avatar_url: Optional[str] = ""
    provider: str = "email"
    notification_prefs: NotificationPreferences
