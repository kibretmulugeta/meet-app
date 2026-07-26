from pydantic import BaseModel
from typing import Optional

class NotificationOut(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    type: str  # invitation, status_update, reminder, system
    related_appointment_id: Optional[str] = ""
    is_read: bool = False
    created_at: str
