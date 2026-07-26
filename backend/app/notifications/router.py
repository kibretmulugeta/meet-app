from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from app.database import get_database
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])

@router.get("")
async def get_my_notifications(current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        return []

    cursor = db["notifications"].find({"user_id": current_user["_id"]}).sort("created_at", -1).limit(50)
    notifications = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        doc["id"] = doc["_id"]
        notifications.append(doc)
    return notifications

@router.get("/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        return {"unread_count": 0}

    count = await db["notifications"].count_documents({"user_id": current_user["_id"], "is_read": False})
    return {"unread_count": count}

@router.put("/{notif_id}/read")
async def mark_notification_read(notif_id: str, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    try:
        query = {"_id": ObjectId(notif_id), "user_id": current_user["_id"]}
    except Exception:
        query = {"_id": notif_id, "user_id": current_user["_id"]}

    res = await db["notifications"].update_one(query, {"$set": {"is_read": True}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")

    return {"message": "Notification marked as read"}

@router.put("/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    res = await db["notifications"].update_many(
        {"user_id": current_user["_id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": f"Marked {res.modified_count} notifications as read"}
