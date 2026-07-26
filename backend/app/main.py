import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.reminders.scheduler import start_reminder_scheduler, stop_reminder_scheduler

# Import Routers
from app.auth.router import router as auth_router
from app.users.router import router as users_router
from app.contacts.router import router as contacts_router
from app.appointments.router import router as appointments_router
from app.notifications.router import router as notifications_router
from app.maps.router import router as maps_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("scheduler.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Initializing Scheduler Backend Services...")
    await connect_to_mongo()
    start_reminder_scheduler()
    yield
    # Shutdown
    logger.info("Shutting down Scheduler Backend Services...")
    stop_reminder_scheduler()
    await close_mongo_connection()

app = FastAPI(
    title="Scheduler API",
    description="Production-ready scheduling application API with Google Maps, Contacts, OAuth, and Notifications",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
origins = [
    settings.FRONTEND_URL,
    "http://localhost:5173",
    "http://localhost:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(contacts_router)
app.include_router(appointments_router)
app.include_router(notifications_router)
app.include_router(maps_router)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "Scheduler API",
        "version": "1.0.0",
        "environment": settings.ENVIRONMENT
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
