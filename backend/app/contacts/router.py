from fastapi import APIRouter, HTTPException, Query, Depends
from bson import ObjectId
from typing import Optional, List
from datetime import datetime, timezone
from app.database import get_database
from app.core.dependencies import get_current_user
from app.contacts.schemas import ContactCreate
from app.integrations.google_calendar import fetch_google_contacts

router = APIRouter(prefix="/api/contacts", tags=["Contacts"])

@router.get("")
async def get_contacts(current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        return []

    cursor = db["contacts"].find({"user_id": current_user["_id"]})
    contacts = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        doc["id"] = doc["_id"]
        contacts.append(doc)
    return contacts

@router.get("/search")
async def search_contacts(q: str = Query("", min_length=0), current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        return []

    query_filter = {"user_id": current_user["_id"]}
    if q.strip():
        regex = {"$regex": q.strip(), "$options": "i"}
        query_filter["$or"] = [
            {"name": regex},
            {"email": regex},
            {"phone": regex}
        ]

    cursor = db["contacts"].find(query_filter).limit(20)
    contacts = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        doc["id"] = doc["_id"]
        contacts.append(doc)

    # Also search global registered users to make participant selection seamless
    if q.strip():
        user_cursor = db["users"].find({
            "_id": {"$ne": current_user["_id"]},
            "$or": [
                {"name": {"$regex": q.strip(), "$options": "i"}},
                {"full_name": {"$regex": q.strip(), "$options": "i"}},
                {"email": {"$regex": q.strip(), "$options": "i"}}
            ]
        }).limit(5)
        
        existing_emails = {c.get("email") for c in contacts if c.get("email")}
        async for u in user_cursor:
            u_email = u.get("email")
            if u_email and u_email not in existing_emails:
                contacts.append({
                    "id": str(u["_id"]),
                    "_id": str(u["_id"]),
                    "user_id": current_user["_id"],
                    "name": u.get("full_name") or u_email.split("@")[0],
                    "email": u_email,
                    "phone": u.get("phone_number", ""),
                    "source": "registered_user",
                    "has_account": True,
                    "avatar_url": u.get("avatar_url", "")
                })

    return contacts

@router.post("")
async def create_contact(payload: ContactCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    email_str = payload.email.lower() if payload.email else ""
    
    # Check if this contact email belongs to an existing user account
    has_account = False
    if email_str:
        user_match = await db["users"].find_one({"email": email_str})
        if user_match:
            has_account = True

    contact_doc = {
        "user_id": current_user["_id"],
        "name": payload.name,
        "email": email_str,
        "phone": payload.phone or "",
        "source": "manual",
        "has_account": has_account,
        "avatar_url": f"https://api.dicebear.com/7.x/avataaars/svg?seed={email_str or payload.name}",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    res = await db["contacts"].insert_one(contact_doc)
    contact_doc["_id"] = str(res.inserted_id)
    contact_doc["id"] = contact_doc["_id"]
    return contact_doc

@router.post("/sync-google")
async def sync_google_contacts(google_access_token: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    g_contacts = await fetch_google_contacts(google_access_token)
    imported_count = 0

    for c in g_contacts:
        c_email = c.get("email", "").lower()
        if not c_email:
            continue
            
        existing = await db["contacts"].find_one({"user_id": current_user["_id"], "email": c_email})
        if not existing:
            has_account = bool(await db["users"].find_one({"email": c_email}))
            c_doc = {
                "user_id": current_user["_id"],
                "name": c.get("name"),
                "email": c_email,
                "phone": c.get("phone", ""),
                "source": "google",
                "has_account": has_account,
                "avatar_url": c.get("avatar_url") or f"https://api.dicebear.com/7.x/avataaars/svg?seed={c_email}",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db["contacts"].insert_one(c_doc)
            imported_count += 1

    return {"message": f"Successfully synced {imported_count} new contacts from Google Contacts"}
