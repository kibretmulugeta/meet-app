from pydantic import BaseModel, EmailStr
from typing import Optional

class ContactCreate(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = ""

class ContactOut(BaseModel):
    id: str
    user_id: str
    name: str
    email: Optional[str] = ""
    phone: Optional[str] = ""
    source: str = "manual"  # manual or google
    has_account: bool = False
    avatar_url: Optional[str] = ""
