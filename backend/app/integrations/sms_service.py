import logging
import httpx
from app.config import settings

logger = logging.getLogger("scheduler.sms")

async def send_sms(to_phone: str, message: str) -> bool:
    """
    Sends an SMS notification using configured provider (Twilio API or Mock fallback).
    """
    if not to_phone:
        logger.warning("No phone number provided, skipping SMS dispatch.")
        return False

    provider = (settings.SMS_PROVIDER or "mock").lower()

    # 1. Twilio API
    if provider == "twilio" and settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN:
        try:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
            async with httpx.AsyncClient() as client:
                res = await client.post(
                    url,
                    auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
                    data={
                        "From": settings.TWILIO_PHONE_NUMBER,
                        "To": to_phone,
                        "Body": message
                    },
                    timeout=10.0
                )
                if res.status_code in [200, 201]:
                    logger.info(f"SMS sent successfully via Twilio to {to_phone}")
                    return True
                else:
                    logger.error(f"Twilio SMS error ({res.status_code}): {res.text}")
        except Exception as e:
            logger.error(f"Failed to send SMS via Twilio: {e}")

    # 2. Mock Fallback
    logger.info(f"📱 [MOCK SMS DISPATCH]")
    logger.info(f"To: {to_phone}")
    logger.info(f"Body: {message}")
    return True
