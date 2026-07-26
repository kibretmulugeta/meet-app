import logging
from datetime import datetime, timezone
from bson import ObjectId
from app.database import get_database
from app.notifications.service import dispatch_notification

logger = logging.getLogger("scheduler.reminders")

async def process_due_reminders():
    """
    Scans the reminders collection for unsent reminders scheduled on or before current time,
    dispatches notifications, and marks them as sent.
    """
    db = get_database()
    if db is None:
        return

    now_iso = datetime.now(timezone.utc).isoformat()
    cursor = db["reminders"].find({"sent": False, "scheduled_for": {"$lte": now_iso}})

    due_reminders = []
    async for doc in cursor:
        due_reminders.append(doc)

    if not due_reminders:
        return

    logger.info(f"Found {len(due_reminders)} due reminders to process.")

    for r in due_reminders:
        appointment_id = r.get("appointment_id")
        user_id = r.get("user_id")
        reminder_type = r.get("reminder_type", "upcoming")

        # Fetch associated appointment
        try:
            apt = await db["appointments"].find_one({"_id": ObjectId(appointment_id)})
        except Exception:
            apt = await db["appointments"].find_one({"_id": appointment_id})

        if apt and apt.get("status") != "cancelled":
            title = f"Reminder ({reminder_type}): {apt['title']}"
            msg = f"Upcoming appointment '{apt['title']}' starts at {apt.get('start_time')}. Location: {apt.get('location', {}).get('name')}"
            
            # Send to organizer
            await dispatch_notification(
                user_id=user_id,
                title=title,
                message=msg,
                notification_type="reminder",
                related_appointment_id=appointment_id
            )

            # Send to accepted participants
            for p in apt.get("participants", []):
                if p.get("user_id") and p.get("status") == "accepted" and p.get("user_id") != user_id:
                    await dispatch_notification(
                        user_id=p["user_id"],
                        title=title,
                        message=msg,
                        notification_type="reminder",
                        related_appointment_id=appointment_id
                    )

        # Mark reminder as sent
        await db["reminders"].update_one({"_id": r["_id"]}, {"$set": {"sent": True, "sent_at": now_iso}})
