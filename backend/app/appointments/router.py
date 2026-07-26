import logging
import secrets
from fastapi import APIRouter, HTTPException, Query, Depends
from bson import ObjectId
from datetime import datetime, timedelta, timezone
from typing import Optional
from app.config import settings
from app.database import get_database
from app.core.dependencies import get_current_user, get_optional_user
from app.appointments.schemas import (
    AppointmentCreate,
    AppointmentStatusUpdate,
    ConflictCheckRequest
)
from app.notifications.service import dispatch_notification
from app.integrations.email_service import render_appointment_invitation_email, send_email
from app.integrations.sms_service import send_sms

logger = logging.getLogger("scheduler.appointments")
router = APIRouter(prefix="/api/appointments", tags=["Appointments"])

def format_doc_id(doc: dict) -> dict:
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
        doc["id"] = doc["_id"]
    return doc

@router.post("/check-conflict")
async def check_appointment_conflict(payload: ConflictCheckRequest, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        return {"has_conflict": False, "conflicting_appointments": []}

    req_start = payload.start_time
    req_end = payload.end_time

    # Find overlapping appointments where user is organizer OR accepted participant
    query = {
        "$or": [
            {"organizer_id": current_user["_id"]},
            {"participants": {"$elemMatch": {"user_id": current_user["_id"], "status": "accepted"}}}
        ],
        "status": {"$ne": "cancelled"},
        "start_time": {"$lt": req_end},
        "end_time": {"$gt": req_start}
    }

    if payload.exclude_appointment_id:
        try:
            query["_id"] = {"$ne": ObjectId(payload.exclude_appointment_id)}
        except Exception:
            query["_id"] = {"$ne": payload.exclude_appointment_id}

    cursor = db["appointments"].find(query)
    conflicts = []
    async for doc in cursor:
        conflicts.append(format_doc_id(doc))

    return {
        "has_conflict": len(conflicts) > 0,
        "conflicting_appointments": conflicts
    }

@router.post("")
async def create_appointment(payload: AppointmentCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection error")

    # Validate dates
    try:
        start_dt = datetime.fromisoformat(payload.start_time.replace("Z", "+00:00"))
        end_dt = datetime.fromisoformat(payload.end_time.replace("Z", "+00:00"))
        if end_dt <= start_dt:
            raise HTTPException(status_code=400, detail="End time must be after start time.")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid ISO date format: {e}")

    # Process participants
    processed_participants = []
    invitation_token = secrets.token_urlsafe(16)

    for p in payload.participants:
        p_email = p.email.lower()
        p_user = await db["users"].find_one({"email": p_email})
        
        participant_entry = {
            "user_id": str(p_user["_id"]) if p_user else "",
            "name": p.name or (p_user.get("full_name") if p_user else p_email.split("@")[0]),
            "email": p_email,
            "phone": p.phone or (p_user.get("phone_number") if p_user else ""),
            "status": "pending",
            "invited_at": datetime.now(timezone.utc).isoformat()
        }
        processed_participants.append(participant_entry)

    # Format Google Maps URL if missing
    loc = payload.location.dict()
    if not loc.get("google_maps_url"):
        if loc.get("latitude") and loc.get("longitude"):
            loc["google_maps_url"] = f"https://www.google.com/maps/search/?api=1&query={loc['latitude']},{loc['longitude']}"
        else:
            loc["google_maps_url"] = f"https://www.google.com/maps/search/?api=1&query={loc['name'].replace(' ', '+')}"

    appointment_doc = {
        "title": payload.title,
        "description": payload.description or "",
        "organizer_id": current_user["_id"],
        "organizer_name": current_user.get("full_name") or current_user.get("email"),
        "organizer_email": current_user.get("email"),
        "participants": processed_participants,
        "start_time": payload.start_time,
        "end_time": payload.end_time,
        "timezone": payload.timezone or "UTC",
        "location": loc,
        "status": "pending" if processed_participants else "accepted",
        "invitation_token": invitation_token,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }

    res = await db["appointments"].insert_one(appointment_doc)
    appointment_id = str(res.inserted_id)
    appointment_doc["_id"] = appointment_id
    appointment_doc["id"] = appointment_id

    # Create scheduled reminders (24h, 1h, 15m before event)
    reminder_times = [
        ("24h", start_dt - timedelta(hours=24)),
        ("1h", start_dt - timedelta(hours=1)),
        ("15m", start_dt - timedelta(minutes=15))
    ]

    for label, rem_dt in reminder_times:
        if rem_dt > datetime.now(timezone.utc):
            rem_doc = {
                "appointment_id": appointment_id,
                "user_id": current_user["_id"],
                "reminder_type": label,
                "scheduled_for": rem_dt.isoformat(),
                "sent": False
            }
            await db["reminders"].insert_one(rem_doc)

    # Send invitations to all participants
    organizer_name = current_user.get("full_name") or current_user.get("email")
    invite_url = f"{settings.FRONTEND_URL}/invitation/{invitation_token}"

    date_formatted = start_dt.strftime("%A, %B %d, %Y")
    time_formatted = f"{start_dt.strftime('%I:%M %p')} - {end_dt.strftime('%I:%M %p')}"

    for p in processed_participants:
        subject, email_html, email_text = render_appointment_invitation_email(
            organizer_name=organizer_name,
            title=payload.title,
            description=payload.description or "",
            date_str=date_formatted,
            time_str=time_formatted,
            location_name=loc["name"],
            address=loc["address"],
            google_maps_url=loc["google_maps_url"],
            invite_link=invite_url
        )

        sms_msg = f"Scheduler Invitation: {organizer_name} invited you to '{payload.title}' on {date_formatted} at {start_dt.strftime('%I:%M %p')}. Location: {loc['name']}. Respond: {invite_url}"

        if p["user_id"]:
            # If user already registered in Scheduler
            await dispatch_notification(
                user_id=p["user_id"],
                title=f"New Invitation: {payload.title}",
                message=f"{organizer_name} has invited you to {payload.title} on {date_formatted}.",
                notification_type="invitation",
                related_appointment_id=appointment_id,
                email_html=email_html,
                email_text=email_text,
                sms_text=sms_msg
            )
        else:
            # Send raw Email & SMS for unregistered contacts
            if p["email"]:
                await send_email(p["email"], subject, email_html, email_text)
            if p["phone"]:
                await send_sms(p["phone"], sms_msg)

    return appointment_doc

@router.get("")
async def get_appointments(
    role: Optional[str] = Query("all"), # all, organized, invited, pending
    current_user: dict = Depends(get_current_user)
):
    db = get_database()
    if db is None:
        return []

    user_id = current_user["_id"]
    user_email = current_user["email"].lower()

    if role == "organized":
        query = {"organizer_id": user_id}
    elif role == "invited":
        query = {"$or": [{"participants.user_id": user_id}, {"participants.email": user_email}]}
    elif role == "pending":
        query = {
            "participants": {
                "$elemMatch": {
                    "$or": [{"user_id": user_id}, {"email": user_email}],
                    "status": "pending"
                }
            }
        }
    else:  # all
        query = {
            "$or": [
                {"organizer_id": user_id},
                {"participants.user_id": user_id},
                {"participants.email": user_email}
            ]
        }

    cursor = db["appointments"].find(query).sort("start_time", 1)
    appointments = []
    async for doc in cursor:
        appointments.append(format_doc_id(doc))

    return appointments

@router.get("/public/invitation/{token}")
async def get_public_invitation(token: str):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection error")

    appointment = await db["appointments"].find_one({"invitation_token": token})
    if not appointment:
        raise HTTPException(status_code=404, detail="Invitation not found or link has expired.")

    return format_doc_id(appointment)

@router.post("/public/invitation/{token}/respond")
async def respond_public_invitation(token: str, payload: AppointmentStatusUpdate, email: Optional[str] = Query("")):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection error")

    appointment = await db["appointments"].find_one({"invitation_token": token})
    if not appointment:
        raise HTTPException(status_code=404, detail="Invitation not found")

    new_status = payload.status.lower()
    if new_status not in ["accepted", "declined", "tentative"]:
        raise HTTPException(status_code=400, detail="Invalid status value")

    # Update matching participant in array
    updated = False
    for p in appointment.get("participants", []):
        if not email or p.get("email", "").lower() == email.lower():
            p["status"] = new_status
            updated = True

    if not updated and appointment.get("participants"):
        appointment["participants"][0]["status"] = new_status

    await db["appointments"].update_one(
        {"_id": appointment["_id"]},
        {"$set": {"participants": appointment["participants"], "updated_at": datetime.now(timezone.utc).isoformat()}}
    )

    # Notify organizer
    organizer_id = appointment.get("organizer_id")
    if organizer_id:
        await dispatch_notification(
            user_id=organizer_id,
            title=f"Invitation {new_status.title()}: {appointment['title']}",
            message=f"A participant has mark their response as '{new_status.title()}' for {appointment['title']}.",
            notification_type="status_update",
            related_appointment_id=str(appointment["_id"])
        )

    return {"message": f"Invitation status successfully updated to {new_status}"}

@router.get("/{appointment_id}")
async def get_appointment_detail(appointment_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    try:
        query = {"_id": ObjectId(appointment_id)}
    except Exception:
        query = {"_id": appointment_id}

    doc = await db["appointments"].find_one(query)
    if not doc:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Check authorization
    user_id = current_user["_id"]
    user_email = current_user["email"].lower()
    is_organizer = doc.get("organizer_id") == user_id
    is_participant = any(
        p.get("user_id") == user_id or p.get("email", "").lower() == user_email 
        for p in doc.get("participants", [])
    )

    if not is_organizer and not is_participant:
        raise HTTPException(status_code=403, detail="You do not have access to view this appointment.")

    return format_doc_id(doc)

@router.post("/{appointment_id}/respond")
async def respond_to_appointment(appointment_id: str, payload: AppointmentStatusUpdate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    try:
        query = {"_id": ObjectId(appointment_id)}
    except Exception:
        query = {"_id": appointment_id}

    appointment = await db["appointments"].find_one(query)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    user_id = current_user["_id"]
    user_email = current_user["email"].lower()
    new_status = payload.status.lower()

    if new_status not in ["accepted", "declined", "tentative"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    participants = appointment.get("participants", [])
    found_participant = False

    for p in participants:
        if p.get("user_id") == user_id or p.get("email", "").lower() == user_email:
            p["status"] = new_status
            p["user_id"] = user_id  # Link account if not previously linked
            found_participant = True

    if not found_participant:
        raise HTTPException(status_code=403, detail="You are not a participant in this appointment.")

    await db["appointments"].update_one(
        query,
        {"$set": {"participants": participants, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )

    # Notify organizer
    organizer_id = appointment.get("organizer_id")
    responder_name = current_user.get("full_name") or current_user.get("email")

    if organizer_id and organizer_id != user_id:
        await dispatch_notification(
            user_id=organizer_id,
            title=f"{responder_name} {new_status.title()} Invitation",
            message=f"{responder_name} responded '{new_status.title()}' to your appointment: {appointment['title']}.",
            notification_type="status_update",
            related_appointment_id=appointment_id
        )

    return {"message": f"Successfully updated response to {new_status}"}

@router.post("/{appointment_id}/cancel")
async def cancel_appointment(appointment_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    try:
        query = {"_id": ObjectId(appointment_id)}
    except Exception:
        query = {"_id": appointment_id}

    appointment = await db["appointments"].find_one(query)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appointment.get("organizer_id") != current_user["_id"]:
        raise HTTPException(status_code=403, detail="Only the organizer can cancel this appointment.")

    await db["appointments"].update_one(
        query,
        {"$set": {"status": "cancelled", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )

    # Notify all participants
    organizer_name = current_user.get("full_name") or current_user.get("email")
    for p in appointment.get("participants", []):
        if p.get("user_id"):
            await dispatch_notification(
                user_id=p["user_id"],
                title=f"Cancelled: {appointment['title']}",
                message=f"{organizer_name} has cancelled the appointment '{appointment['title']}'.",
                notification_type="status_update",
                related_appointment_id=appointment_id
            )

    return {"message": "Appointment successfully cancelled."}

@router.delete("/{appointment_id}")
async def delete_appointment(appointment_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    try:
        query = {"_id": ObjectId(appointment_id)}
    except Exception:
        query = {"_id": appointment_id}

    appointment = await db["appointments"].find_one(query)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if appointment.get("organizer_id") != current_user["_id"]:
        raise HTTPException(status_code=403, detail="Only the organizer can delete this appointment.")

    await db["appointments"].delete_one(query)
    await db["reminders"].delete_many({"appointment_id": appointment_id})

    return {"message": "Appointment deleted successfully."}
