import logging
import httpx
from fastapi import APIRouter, HTTPException, status, Depends
from bson import ObjectId
from datetime import datetime, timezone
from app.config import settings
from app.database import get_database
from app.core.security import get_password_hash, verify_password, create_access_token
from app.auth.schemas import UserRegister, UserLogin, OAuthCodeLogin, TokenResponse
from app.core.dependencies import get_current_user

logger = logging.getLogger("scheduler.auth")
router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def format_user_doc(user_doc: dict) -> dict:
    user_doc["_id"] = str(user_doc["_id"])
    user_doc.pop("hashed_password", None)
    return user_doc

@router.post("/register", response_model=TokenResponse)
async def register_user(payload: UserRegister):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    existing = await db["users"].find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user_dict = {
        "email": payload.email.lower(),
        "hashed_password": get_password_hash(payload.password),
        "full_name": payload.full_name,
        "phone_number": payload.phone_number or "",
        "timezone": payload.timezone or "UTC",
        "avatar_url": f"https://api.dicebear.com/7.x/avataaars/svg?seed={payload.email}",
        "provider": "email",
        "notification_prefs": {
            "email": True,
            "sms": True,
            "in_app": True
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    result = await db["users"].insert_one(user_dict)
    user_dict["_id"] = str(result.inserted_id)

    # Automatically connect any matching contacts in existing user contact lists
    await db["contacts"].update_many(
        {"email": payload.email.lower()},
        {"$set": {"has_account": True}}
    )

    access_token = create_access_token(user_dict["_id"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": format_user_doc(user_dict)
    }

@router.post("/login", response_model=TokenResponse)
async def login_user(payload: UserLogin):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    user = await db["users"].find_one({"email": payload.email.lower()})
    if not user or not user.get("hashed_password"):
        raise HTTPException(status_code=400, detail="Invalid email or password.")

    if not verify_password(payload.password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Invalid email or password.")

    user_data = format_user_doc(user)
    access_token = create_access_token(user_data["_id"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_data
    }

@router.post("/google", response_model=TokenResponse)
async def google_oauth_login(payload: OAuthCodeLogin):
    """
    Exchanges OAuth code for Google access token or verifies token, creates/logs in user.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    # If code is passed, exchange code with Google OAuth endpoint
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        # Graceful fallback for local development testing without live OAuth app
        email = f"google_demo_{payload.code[:6]}@example.com"
        full_name = "Google User (Demo)"
        google_id = f"google_{payload.code}"
        avatar_url = f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}"
    else:
        try:
            async with httpx.AsyncClient() as client:
                # Exchange code for tokens
                token_url = "https://oauth2.googleapis.com/token"
                redirect_uri = payload.redirect_uri or settings.GOOGLE_REDIRECT_URI
                token_res = await client.post(token_url, data={
                    "code": payload.code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code"
                })
                
                if token_res.status_code != 200:
                    raise HTTPException(status_code=400, detail=f"Google token exchange failed: {token_res.text}")
                
                tokens = token_res.json()
                access_token_google = tokens.get("access_token")

                # Fetch Google profile info
                user_info_res = await client.get(
                    "https://www.googleapis.com/oauth2/v2/userinfo",
                    headers={"Authorization": f"Bearer {access_token_google}"}
                )
                if user_info_res.status_code != 200:
                    raise HTTPException(status_code=400, detail="Failed to fetch Google profile")
                
                g_user = user_info_res.json()
                email = g_user.get("email").lower()
                full_name = g_user.get("name") or email.split("@")[0]
                google_id = g_user.get("id")
                avatar_url = g_user.get("picture") or f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}"
        except Exception as e:
            logger.error(f"Google OAuth Exception: {e}")
            raise HTTPException(status_code=400, detail=f"Google OAuth failed: {str(e)}")

    user = await db["users"].find_one({"email": email})
    if not user:
        user_dict = {
            "email": email,
            "google_id": google_id,
            "full_name": full_name,
            "phone_number": "",
            "timezone": "UTC",
            "avatar_url": avatar_url,
            "provider": "google",
            "notification_prefs": {"email": True, "sms": True, "in_app": True},
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        res = await db["users"].insert_one(user_dict)
        user_dict["_id"] = str(res.inserted_id)
        user = user_dict
    else:
        user = format_user_doc(user)

    access_token = create_access_token(user["_id"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/github", response_model=TokenResponse)
async def github_oauth_login(payload: OAuthCodeLogin):
    db = get_database()
    if db is None:
        raise HTTPException(status_code=500, detail="Database error")

    if not settings.GITHUB_CLIENT_ID or not settings.GITHUB_CLIENT_SECRET:
        email = f"github_demo_{payload.code[:6]}@example.com"
        full_name = "GitHub User (Demo)"
        avatar_url = f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}"
        github_id = f"gh_{payload.code}"
    else:
        try:
            async with httpx.AsyncClient() as client:
                token_res = await client.post(
                    "https://github.com/login/oauth/access_token",
                    headers={"Accept": "application/json"},
                    data={
                        "client_id": settings.GITHUB_CLIENT_ID,
                        "client_secret": settings.GITHUB_CLIENT_SECRET,
                        "code": payload.code,
                        "redirect_uri": payload.redirect_uri or settings.GITHUB_REDIRECT_URI
                    }
                )
                tokens = token_res.json()
                gh_access_token = tokens.get("access_token")

                # User profile
                user_res = await client.get(
                    "https://api.github.com/user",
                    headers={"Authorization": f"token {gh_access_token}"}
                )
                gh_user = user_res.json()
                
                # Emails
                email_res = await client.get(
                    "https://api.github.com/user/emails",
                    headers={"Authorization": f"token {gh_access_token}"}
                )
                emails = email_res.json() if email_res.status_code == 200 else []
                primary_email = next((e["email"] for e in emails if e.get("primary")), gh_user.get("email"))
                
                if not primary_email:
                    primary_email = f"{gh_user.get('login')}@users.noreply.github.com"

                email = primary_email.lower()
                full_name = gh_user.get("name") or gh_user.get("login")
                avatar_url = gh_user.get("avatar_url")
                github_id = str(gh_user.get("id"))
        except Exception as e:
            logger.error(f"GitHub OAuth error: {e}")
            raise HTTPException(status_code=400, detail=f"GitHub OAuth failed: {str(e)}")

    user = await db["users"].find_one({"email": email})
    if not user:
        user_dict = {
            "email": email,
            "github_id": github_id,
            "full_name": full_name,
            "phone_number": "",
            "timezone": "UTC",
            "avatar_url": avatar_url,
            "provider": "github",
            "notification_prefs": {"email": True, "sms": True, "in_app": True},
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        res = await db["users"].insert_one(user_dict)
        user_dict["_id"] = str(res.inserted_id)
        user = user_dict
    else:
        user = format_user_doc(user)

    access_token = create_access_token(user["_id"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    return {"message": "Logged out successfully"}
