import React, { useState, useEffect } from 'react';
import { MapPin, Search, ExternalLink, Navigation } from 'lucide-react';
import api from '../../services/api';

export const GoogleMapPicker = ({ value, onChange }) => {
  const [query, setQuery] = useState(value?.name || '');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (value?.name) {
      setQuery(value.name);
    }
  }, [value]);

  const handleSearch = async (text) => {
    setQuery(text);
    if (!text.trim() || text.length < 2) {
      setSuggestions([]);
      return;
    }

    setLoading(true);
    try {
      const res = await api.get('/api/maps/search', { params: { q: text } });
      setSuggestions(res.data);
      setShowSuggestions(true);
    } catch (err) {
      console.error("Failed to search places:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlace = async (place) => {
    setShowSuggestions(false);
    setQuery(place.name);

    try {
      const detailRes = await api.get(`/api/maps/place/${place.place_id}`);
      const placeData = detailRes.data;
      
      const locationObj = {
        name: placeData.name || place.name,
        address: placeData.address || place.address,
        latitude: placeData.latitude || 37.7749,
        longitude: placeData.longitude || -122.4194,
        place_id: placeData.place_id || place.place_id,
        google_maps_url: placeData.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeData.name || place.name)}`
      };
      onChange(locationObj);
    } catch (err) {
      console.error("Failed to fetch place details:", err);
      // Fallback
      onChange({
        name: place.name,
        address: place.address || place.name,
        latitude: 37.7749,
        longitude: -122.4194,
        place_id: place.place_id,
        google_maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`
      });
    }
  };

  const selectedLoc = value || {};
  const mapsDirectionsUrl = selectedLoc.latitude && selectedLoc.longitude
    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedLoc.latitude},${selectedLoc.longitude}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selectedLoc.name || 'Location')}`;

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
          Search Appointment Location (Google Maps)
        </label>
        <div className="relative flex items-center">
          <MapPin className="absolute left-3.5 w-5 h-5 text-brand-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => query.length >= 2 && setShowSuggestions(true)}
            placeholder="Search place, coffee shop, address e.g. Starbucks Bole"
            className="w-full pl-11 pr-10 py-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
          />
          {loading && (
            <div className="absolute right-3.5 w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-30 left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
            {suggestions.map((p, idx) => (
              <button
                key={p.place_id || idx}
                type="button"
                onClick={() => handleSelectPlace(p)}
                className="w-full text-left px-4 py-3 hover:bg-slate-800/80 border-b border-slate-800/50 last:border-0 transition flex items-start gap-3"
              >
                <MapPin className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-slate-100">{p.name}</div>
                  <div className="text-xs text-slate-400">{p.address}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Location Details & Preview */}
      {selectedLoc.name && (
        <div className="p-4 bg-slate-900/90 border border-brand-500/30 rounded-xl space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">{selectedLoc.name}</h4>
                <p className="text-xs text-slate-400">{selectedLoc.address}</p>
              </div>
            </div>
            <a
              href={mapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" />
              Open Directions
            </a>
          </div>

          {/* Interactive Map Visual Representation */}
          <div className="relative h-44 w-full bg-slate-950 border border-slate-800 rounded-lg overflow-hidden flex flex-col items-center justify-center text-center p-4">
            <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
            <div className="relative z-10 space-y-2">
              <div className="inline-flex p-3 bg-brand-600/30 border border-brand-500/40 rounded-full text-brand-300 animate-bounce">
                <MapPin className="w-6 h-6 text-brand-400" />
              </div>
              <p className="text-xs font-medium text-slate-300">{selectedLoc.name}</p>
              <p className="text-[11px] text-slate-500 font-mono">
                Lat: {selectedLoc.latitude?.toFixed(4)} | Lng: {selectedLoc.longitude?.toFixed(4)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
