import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.reminders.service import process_due_reminders

logger = logging.getLogger("scheduler.background")

scheduler = AsyncIOScheduler()

def start_reminder_scheduler():
    if not scheduler.running:
        scheduler.add_job(process_due_reminders, 'interval', seconds=60, id='reminder_job', replace_existing=True)
        scheduler.start()
        logger.info("Background reminder scheduler started (runs every 60s).")

def stop_reminder_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Background reminder scheduler stopped.")
