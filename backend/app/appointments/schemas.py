from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List

class LocationModel(BaseModel):
    name: str
    address: str
    latitude: float = 0.0
    longitude: float = 0.0
    place_id: Optional[str] = ""
    google_maps_url: Optional[str] = ""

class ParticipantInvite(BaseModel):
    email: EmailStr
    name: Optional[str] = ""
    phone: Optional[str] = ""

class AppointmentCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: Optional[str] = ""
    start_time: str  # ISO string e.g. "2026-08-15T10:00:00Z"
    end_time: str    # ISO string e.g. "2026-08-15T11:00:00Z"
    timezone: Optional[str] = "UTC"
    location: LocationModel
    participants: List[ParticipantInvite] = []

class AppointmentStatusUpdate(BaseModel):
    status: str  # accepted, declined, tentative

class ConflictCheckRequest(BaseModel):
    start_time: str
    end_time: str
    exclude_appointment_id: Optional[str] = None
