import logging
from datetime import datetime, timezone
from bson import ObjectId
from app.database import get_database
from app.integrations.email_service import send_email
from app.integrations.sms_service import send_sms

logger = logging.getLogger("scheduler.notifications")

async def dispatch_notification(
    user_id: str,
    title: str,
    message: str,
    notification_type: str = "invitation",
    related_appointment_id: str = "",
    email_html: str = "",
    email_text: str = "",
    sms_text: str = ""
):
    """
    Dispatches a notification across configured channels (In-App, Email, SMS)
    respecting the recipient's notification preferences.
    """
    db = get_database()
    if db is None:
        logger.error("Database connection unavailable for notification dispatch.")
        return

    # Fetch user preferences
    try:
        user = await db["users"].find_one({"_id": ObjectId(user_id)})
    except Exception:
        user = await db["users"].find_one({"_id": user_id})

    if not user:
        logger.warning(f"Target user {user_id} not found for notification dispatch.")
        return

    prefs = user.get("notification_prefs", {"email": True, "sms": True, "in_app": True})
    
    # 1. In-App Notification
    if prefs.get("in_app", True):
        notif_doc = {
            "user_id": str(user["_id"]),
            "title": title,
            "message": message,
            "type": notification_type,
            "related_appointment_id": related_appointment_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db["notifications"].insert_one(notif_doc)
        logger.info(f"In-App notification saved for user {user.get('email')}")

    # 2. Email Notification
    if prefs.get("email", True) and user.get("email"):
        await send_email(
            to_email=user["email"],
            subject=title,
            html_body=email_html or f"<h3>{title}</h3><p>{message}</p>",
            text_body=email_text or message
        )

    # 3. SMS Notification
    if prefs.get("sms", True) and user.get("phone_number"):
        sms_body = sms_text or f"{title}: {message}"
        await send_sms(to_phone=user["phone_number"], message=sms_body)
