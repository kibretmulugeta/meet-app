import logging
import httpx
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings

logger = logging.getLogger("scheduler.email")

async def send_email(to_email: str, subject: str, html_body: str, text_body: str = ""):
    """
    Sends an email using configured provider (Resend API, SMTP, or Mock log fallback).
    """
    if not to_email:
        logger.warning("No target email provided, skipping email dispatch.")
        return False

    provider = (settings.EMAIL_PROVIDER or "mock").lower()

    # 1. Resend API
    if provider == "resend" and settings.EMAIL_API_KEY:
        try:
            async with httpx.AsyncClient() as client:
                res = await client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.EMAIL_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "from": settings.EMAIL_FROM,
                        "to": [to_email],
                        "subject": subject,
                        "html": html_body,
                        "text": text_body or subject
                    },
                    timeout=10.0
                )
                if res.status_code in [200, 201]:
                    logger.info(f"Email sent successfully via Resend to {to_email}")
                    return True
                else:
                    logger.error(f"Resend email error ({res.status_code}): {res.text}")
        except Exception as e:
            logger.error(f"Failed to send email via Resend: {e}")

    # 2. SMTP Provider
    elif provider == "smtp" and settings.SMTP_HOST and settings.SMTP_USER:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = settings.EMAIL_FROM
            msg["To"] = to_email

            if text_body:
                msg.attach(MIMEText(text_body, "plain"))
            msg.attach(MIMEText(html_body, "html"))

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(settings.EMAIL_FROM, to_email, msg.as_string())
            logger.info(f"Email sent successfully via SMTP to {to_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email via SMTP: {e}")

    # 3. Mock Provider (Default fallback)
    logger.info(f"📧 [MOCK EMAIL DISPATCH]")
    logger.info(f"To: {to_email}")
    logger.info(f"Subject: {subject}")
    logger.info(f"Content Summary: {text_body or html_body[:120]}...")
    return True


def render_appointment_invitation_email(organizer_name: str, title: str, description: str, date_str: str, time_str: str, location_name: str, address: str, google_maps_url: str, invite_link: str) -> tuple[str, str, str]:
    subject = f"Invitation: {title} with {organizer_name}"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; color: #1e293b; margin: 0; padding: 20px; }}
        .card {{ max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }}
        .header {{ text-align: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 24px; }}
        .title {{ color: #4f46e5; font-size: 22px; font-weight: 700; margin: 0 0 8px 0; }}
        .meta-box {{ background: #f8fafc; border-left: 4px solid #4f46e5; padding: 16px; border-radius: 6px; margin: 20px 0; }}
        .meta-item {{ font-size: 14px; margin-bottom: 8px; color: #475569; }}
        .meta-item strong {{ color: #0f172a; }}
        .btn {{ display: inline-block; padding: 12px 24px; color: #ffffff !important; background-color: #4f46e5; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; margin-top: 16px; }}
        .btn-maps {{ background-color: #059669; margin-left: 8px; }}
        .footer {{ font-size: 12px; color: #94a3b8; text-align: center; margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 16px; }}
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h2 style="margin:0; color:#1e293b;">📅 Scheduler Appointment Invitation</h2>
        </div>
        <p>Hello,</p>
        <p><strong>{organizer_name}</strong> has invited you to an appointment!</p>
        
        <div class="meta-box">
          <div class="title">{title}</div>
          {f'<p style="color:#64748b; margin:4px 0 12px 0;">{description}</p>' if description else ''}
          <div class="meta-item"><strong>Date:</strong> {date_str}</div>
          <div class="meta-item"><strong>Time:</strong> {time_str}</div>
          <div class="meta-item"><strong>Location:</strong> {location_name} ({address})</div>
        </div>

        <div style="text-align: center;">
          <a href="{invite_link}" class="btn">View & Respond to Invitation</a>
          {f'<a href="{google_maps_url}" target="_blank" class="btn btn-maps">Google Maps Directions</a>' if google_maps_url else ''}
        </div>

        <div class="footer">
          Sent automatically by Scheduler App. Manage your preferences in your account settings.
        </div>
      </div>
    </body>
    </html>
    """

    text = f"""
    Invitation: {title}
    Organizer: {organizer_name}
    Date: {date_str}
    Time: {time_str}
    Location: {location_name} - {address}
    
    Respond to invitation: {invite_link}
    Google Maps: {google_maps_url}
    """
    
    return subject, html, text
