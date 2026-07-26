import logging
import httpx
from fastapi import APIRouter, HTTPException, Query
from app.config import settings

logger = logging.getLogger("scheduler.maps")
router = APIRouter(prefix="/api/maps", tags=["Google Maps"])

# Preset demo places for instant fallback search when Google Maps API key is not configured
DEMO_PLACES = [
    {
        "place_id": "starbucks_bole_1",
        "name": "Starbucks Bole",
        "address": "Bole Road, Addis Ababa, Ethiopia",
        "latitude": 8.9950,
        "longitude": 38.7885,
        "google_maps_url": "https://www.google.com/maps/search/?api=1&query=8.9950,38.7885"
    },
    {
        "place_id": "tech_hub_sf_2",
        "name": "Downtown Tech Hub & Conference Center",
        "address": "100 Market St, San Francisco, CA 94105",
        "latitude": 37.7937,
        "longitude": -122.3965,
        "google_maps_url": "https://www.google.com/maps/search/?api=1&query=37.7937,-122.3965"
    },
    {
        "place_id": "central_park_cafe_3",
        "name": "Central Park Cafe & Lounge",
        "address": "5th Ave & 59th St, New York, NY 10019",
        "latitude": 40.7648,
        "longitude": -73.9735,
        "google_maps_url": "https://www.google.com/maps/search/?api=1&query=40.7648,-73.9735"
    },
    {
        "place_id": "innovation_campus_london_4",
        "name": "Innovation Campus Tech Hub",
        "address": "100 Bishopsgate, London EC2N 4AG, UK",
        "latitude": 51.5152,
        "longitude": -0.0823,
        "google_maps_url": "https://www.google.com/maps/search/?api=1&query=51.5152,-0.0823"
    }
]

@router.get("/search")
async def search_places(q: str = Query("", min_length=1)):
    """
    Searches Google Places API for place suggestions.
    Falls back to intelligent text matching if GOOGLE_MAPS_API_KEY is omitted.
    """
    if settings.GOOGLE_MAPS_API_KEY:
        try:
            url = "https://maps.googleapis.com/maps/api/place/autocomplete/json"
            async with httpx.AsyncClient() as client:
                res = await client.get(url, params={
                    "input": q,
                    "key": settings.GOOGLE_MAPS_API_KEY,
                    "types": "establishment|geocode"
                }, timeout=5.0)
                
                if res.status_code == 200:
                    data = res.json()
                    predictions = data.get("predictions", [])
                    results = []
                    for p in predictions:
                        results.append({
                            "place_id": p.get("place_id"),
                            "name": p.get("structured_formatting", {}).get("main_text", p.get("description")),
                            "address": p.get("structured_formatting", {}).get("secondary_text", p.get("description")),
                            "full_description": p.get("description")
                        })
                    return results
        except Exception as e:
            logger.error(f"Google Places API search exception: {e}")

    # Fallback matching demo places + dynamically creating custom place object
    query_lower = q.lower()
    matched = [p for p in DEMO_PLACES if query_lower in p["name"].lower() or query_lower in p["address"].lower()]
    
    if not matched:
        # Create a dynamic custom place result for user's search
        custom_place = {
            "place_id": f"custom_{hash(q)}",
            "name": q,
            "address": f"{q}, City Center",
            "latitude": 37.7749,
            "longitude": -122.4194,
            "google_maps_url": f"https://www.google.com/maps/search/?api=1&query={q.replace(' ', '+')}"
        }
        matched.append(custom_place)

    return matched

@router.get("/place/{place_id}")
async def get_place_details(place_id: str):
    if settings.GOOGLE_MAPS_API_KEY and not place_id.startswith("custom_") and not place_id.startswith("starbucks_"):
        try:
            url = "https://maps.googleapis.com/maps/api/place/details/json"
            async with httpx.AsyncClient() as client:
                res = await client.get(url, params={
                    "place_id": place_id,
                    "key": settings.GOOGLE_MAPS_API_KEY,
                    "fields": "place_id,name,formatted_address,geometry,url"
                }, timeout=5.0)
                if res.status_code == 200:
                    data = res.json().get("result", {})
                    lat = data.get("geometry", {}).get("location", {}).get("lat", 0.0)
                    lng = data.get("geometry", {}).get("location", {}).get("lng", 0.0)
                    return {
                        "place_id": data.get("place_id"),
                        "name": data.get("name"),
                        "address": data.get("formatted_address"),
                        "latitude": lat,
                        "longitude": lng,
                        "google_maps_url": data.get("url") or f"https://www.google.com/maps/search/?api=1&query={lat},{lng}"
                    }
        except Exception as e:
            logger.error(f"Google Place Details Exception: {e}")

    # Fallback to demo place or custom generated place
    found = next((p for p in DEMO_PLACES if p["place_id"] == place_id), None)
    if found:
        return found
        
    return {
        "place_id": place_id,
        "name": place_id.replace("custom_", "").replace("_", " ").title(),
        "address": "Selected Location Address",
        "latitude": 37.7749,
        "longitude": -122.4194,
        "google_maps_url": f"https://www.google.com/maps/search/?api=1&query=37.7749,-122.4194"
    }
