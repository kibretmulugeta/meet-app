# Scheduler - Production-Ready Full-Stack Scheduling Platform

**Scheduler** is a full-stack, production-ready appointment scheduling platform featuring an interactive calendar, Google Maps integration, Google Contacts sync, multi-channel Email & SMS notification delivery, and automated background reminder dispatches.

---

## 🌟 Key Features

1. **Complete Authentication**:
   - Email & Password registration & login (bcrypt hashed).
   - Google OAuth 2.0 & GitHub OAuth 2.0 support.
   - JWT access token security.
2. **Interactive 5-Step Appointment Creator**:
   - **Step 1**: Title & Description.
   - **Step 2**: Interactive Date, Time, and Timezone picker with real-time **Schedule Conflict Detection**.
   - **Step 3**: Google Maps place search with Place ID, Lat/Lng pin selection, and direct Directions link generator.
   - **Step 4**: Participant selection from local contacts, registered Scheduler users, or custom email/phone input.
   - **Step 5**: Review summary & automatic multi-channel invitation dispatch.
3. **Multi-View Calendar**:
   - Supports **Month**, **Week**, **Day**, and **Agenda** views.
   - Filtering by "All", "Organized by Me", "Invited to", and "Pending Response".
4. **Google Maps & Directions**:
   - Search establishments and addresses using Google Places API.
   - "Open in Google Maps" button providing turn-by-turn directions.
5. **Contacts & Google People API**:
   - Manage local contacts.
   - Sync Google Contacts via Google People API integration.
   - Automatically detects if invited contacts already possess a Scheduler user account.
6. **Multi-Channel Notifications & Reminders**:
   - **Email Notifications**: Resend / SMTP integration with html/text fallback templates.
   - **SMS Notifications**: Twilio / Vonage SMS dispatch for instant mobile alerts.
   - **In-App Notification Center**: Unread badge counters, polling, and mark read actions.
   - **Background Reminder Engine**: Async worker (`APScheduler`) automatically dispatches 24h, 1h, and 15m pre-appointment alerts.
7. **Public Guest Invitations**:
   - Secure invitation tokens allowing non-registered guests to view appointment details and accept, decline, or mark tentative.

---

## 🏗️ Technology Stack

- **Frontend**: React (Vite, JavaScript), Tailwind CSS, React Router v6, Axios, Lucide Icons, `@googlemaps/js-api-loader`.
- **Backend**: Python 3.11+, FastAPI, Async Motor MongoDB (`motor`), Pydantic v2, `python-jose`, `passlib[bcrypt]`, `apscheduler`, `httpx`.
- **Database**: MongoDB Atlas / Async PyMongo.

---

## 🚀 Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows: venv\Scripts\activate
# On Linux/macOS: source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Run FastAPI Server
uvicorn app.main:app --reload --port 8000
```
Backend server will start at `http://localhost:8000`. API Documentation available at `http://localhost:8000/docs`.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env

# Start Vite Dev Server
npm run dev
```
Frontend application will start at `http://localhost:5173`.

---

## 🌐 Production Deployment Guide

### Database Setup: MongoDB Atlas
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Obtain your Connection String URI and add it as `MONGODB_URI` in `.env`.

### Backend Deployment: Render / Railway
1. Push your repository to GitHub.
2. Connect your repository to Render / Railway using `render.yaml` or build command `pip install -r backend/requirements.txt` and start command `uvicorn app.main:app --host 0.0.0.0 --port 8000`.

### Frontend Deployment: Vercel
1. Import the `frontend` folder into Vercel.
2. Set Environment Variables:
   - `VITE_API_BASE_URL`: URL of your deployed backend (e.g. `https://scheduler-backend.onrender.com`).
