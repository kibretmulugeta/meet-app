import logging
import httpx
from typing import List, Dict, Any, Optional

logger = logging.getLogger("scheduler.google")

async def sync_google_calendar_event(access_token: str, title: str, description: str, start_iso: str, end_iso: str, location: str, attendees_emails: List[str]) -> Optional[str]:
    """
    Creates an event in the user's primary Google Calendar via Google Calendar API.
    Returns the Google Calendar event ID if successful.
    """
    if not access_token:
        logger.warning("No Google access token provided for Calendar sync.")
        return None

    url = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }
    body = {
        "summary": title,
        "description": description,
        "start": {"dateTime": start_iso},
        "end": {"dateTime": end_iso},
        "location": location,
        "attendees": [{"email": email} for email in attendees_emails if email]
    }

    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(url, headers=headers, json=body, timeout=10.0)
            if res.status_code in [200, 201]:
                data = res.json()
                logger.info(f"Google Calendar event created: {data.get('id')}")
                return data.get("id")
            else:
                logger.error(f"Google Calendar API error ({res.status_code}): {res.text}")
    except Exception as e:
        logger.error(f"Error syncing with Google Calendar: {e}")
    return None

async def fetch_google_contacts(access_token: str) -> List[Dict[str, Any]]:
    """
    Fetches contacts from Google People API using OAuth access_token.
    """
    if not access_token:
        return []

    url = "https://people.googleapis.com/v1/people/me/connections"
    params = {
        "personFields": "names,emailAddresses,phoneNumbers,photos",
        "pageSize": 100
    }
    headers = {"Authorization": f"Bearer {access_token}"}

    contacts = []
    try:
        async with httpx.AsyncClient() as client:
            res = await client.get(url, headers=headers, params=params, timeout=10.0)
            if res.status_code == 200:
                data = res.json()
                connections = data.get("connections", [])
                for person in connections:
                    names = person.get("names", [])
                    emails = person.get("emailAddresses", [])
                    phones = person.get("phoneNumbers", [])
                    photos = person.get("photos", [])

                    name = names[0].get("displayName") if names else "Unknown Contact"
                    email = emails[0].get("value") if emails else ""
                    phone = phones[0].get("value") if phones else ""
                    avatar = photos[0].get("url") if photos else ""

                    if email or phone:
                        contacts.append({
                            "name": name,
                            "email": email,
                            "phone": phone,
                            "avatar_url": avatar,
                            "source": "google"
                        })
    except Exception as e:
        logger.error(f"Error fetching Google Contacts: {e}")

    return contacts
