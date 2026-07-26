import logging
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

logger = logging.getLogger("scheduler.database")

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_instance = Database()

async def connect_to_mongo():
    logger.info(f"Connecting to MongoDB at {settings.MONGODB_URI}...")
    try:
        db_instance.client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000)
        db_instance.db = db_instance.client[settings.MONGODB_DB_NAME]
        
        # Test connection ping
        await db_instance.client.admin.command('ping')
        logger.info("Successfully connected to MongoDB Atlas / Local MongoDB!")
        
        # Create indexes asynchronously
        await create_indexes()
    except Exception as e:
        logger.warning(f"MongoDB connection failed: {e}. App will attempt operation per request.")

async def close_mongo_connection():
    if db_instance.client:
        db_instance.client.close()
        logger.info("MongoDB connection closed.")

async def create_indexes():
    if db_instance.db is None:
        return
    try:
        # Users indexes
        await db_instance.db["users"].create_index("email", unique=True)
        
        # Appointments indexes
        await db_instance.db["appointments"].create_index("organizer_id")
        await db_instance.db["appointments"].create_index("start_time")
        await db_instance.db["appointments"].create_index("invitation_token")
        await db_instance.db["appointments"].create_index("participants.email")
        await db_instance.db["appointments"].create_index("participants.user_id")

        # Contacts indexes
        await db_instance.db["contacts"].create_index([("user_id", 1), ("email", 1)])

        # Notifications indexes
        await db_instance.db["notifications"].create_index([("user_id", 1), ("is_read", 1)])

        # Reminders indexes
        await db_instance.db["reminders"].create_index([("scheduled_for", 1), ("sent", 1)])

        logger.info("Database indexes successfully created.")
    except Exception as e:
        logger.warning(f"Index creation warning: {e}")

def get_database():
    return db_instance.db
