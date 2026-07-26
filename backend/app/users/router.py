from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from app.database import get_database
from app.core.dependencies import get_current_user
from app.users.schemas import UserProfileUpdate

router = APIRouter(prefix="/api/users", tags=["Users"])

@router.get("/me")
async def get_my_profile(current_user: dict = Depends(get_current_user)):
    return current_user

@router.put("/me")
async def update_my_profile(payload: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    update_fields = {}
    if payload.full_name is not None:
        update_fields["full_name"] = payload.full_name
    if payload.phone_number is not None:
        update_fields["phone_number"] = payload.phone_number
    if payload.timezone is not None:
        update_fields["timezone"] = payload.timezone
    if payload.avatar_url is not None:
        update_fields["avatar_url"] = payload.avatar_url
    if payload.notification_prefs is not None:
        update_fields["notification_prefs"] = payload.notification_prefs.dict()

    if update_fields:
        user_id = current_user["_id"]
        try:
            query = {"_id": ObjectId(user_id)}
        except Exception:
            query = {"_id": user_id}

        await db["users"].update_one(query, {"$set": update_fields})
        
        # Refetch updated user
        updated_user = await db["users"].find_one(query)
        updated_user["_id"] = str(updated_user["_id"])
        updated_user.pop("hashed_password", None)
        return updated_user

    return current_user
