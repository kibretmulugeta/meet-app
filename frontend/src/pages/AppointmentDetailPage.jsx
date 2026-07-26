import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Navigation, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Trash2, 
  ArrowLeft,
  Share2,
  ExternalLink
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/Badge';

export const AppointmentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAppointmentDetail = async () => {
    try {
      const res = await api.get(`/api/appointments/${id}`);
      setAppointment(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointmentDetail();
  }, [id]);

  const handleResponse = async (status) => {
    setActionLoading(true);
    try {
      await api.post(`/api/appointments/${id}/respond`, { status });
      fetchAppointmentDetail();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    try {
      await api.post(`/api/appointments/${id}/cancel`);
      fetchAppointmentDetail();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this appointment?")) return;
    try {
      await api.delete(`/api/appointments/${id}`);
      navigate('/calendar');
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Loading appointment details...
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="text-rose-400 font-bold">{error || "Appointment not found."}</div>
        <Link to="/calendar" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-xs text-slate-200 rounded-xl">
          <ArrowLeft className="w-4 h-4" /> Back to Calendar
        </Link>
      </div>
    );
  }

  const isOrganizer = appointment.organizer_id === user?._id;
  const myParticipantObj = appointment.participants?.find(
    p => p.user_id === user?._id || p.email?.toLowerCase() === user?.email?.toLowerCase()
  );

  const startDt = parseISO(appointment.start_time);
  const endDt = parseISO(appointment.end_time);
  const loc = appointment.location || {};

  const mapsUrl = loc.google_maps_url || (loc.latitude && loc.longitude
    ? `https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(loc.name || 'Location')}`);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-2">
          {isOrganizer && appointment.status !== 'cancelled' && (
            <button
              onClick={handleCancel}
              className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition"
            >
              Cancel Appointment
            </button>
          )}

          {isOrganizer && (
            <button
              onClick={handleDelete}
              className="p-2 bg-slate-900 hover:bg-rose-600/20 text-slate-400 hover:text-rose-400 border border-slate-800 rounded-xl transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Appointment Hero Card */}
      <div className="p-6 md:p-8 bg-slate-900 border border-slate-800 rounded-3xl space-y-6 shadow-2xl relative">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <StatusBadge status={appointment.status} />
              <span className="text-xs text-slate-500">• Created by {appointment.organizer_name}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white">{appointment.title}</h1>
            {appointment.description && (
              <p className="text-sm text-slate-300 max-w-2xl">{appointment.description}</p>
            )}
          </div>
        </div>

        {/* Date, Time & Location Summary Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-2xl space-y-2">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarIcon className="w-4 h-4 text-brand-400" /> Date & Time
            </div>
            <div className="text-sm font-bold text-white">
              {format(startDt, 'EEEE, MMMM d, yyyy')}
            </div>
            <div className="text-xs text-brand-300 font-medium">
              {format(startDt, 'hh:mm a')} - {format(endDt, 'hh:mm a')} ({appointment.timezone || 'UTC'})
            </div>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-2xl space-y-2">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400" /> Location
              </span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
              >
                Directions <Navigation className="w-3 h-3" />
              </a>
            </div>
            <div className="text-sm font-bold text-white">{loc.name || 'Not specified'}</div>
            <div className="text-xs text-slate-400 truncate">{loc.address}</div>
          </div>
        </div>

        {/* Participant Response Action Toolbar */}
        {!isOrganizer && myParticipantObj && appointment.status !== 'cancelled' && (
          <div className="p-5 bg-slate-950 border border-brand-500/30 rounded-2xl space-y-3">
            <div className="text-xs font-bold text-white">
              Your Response Status: <span className="text-brand-400 uppercase">{myParticipantObj.status}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => handleResponse('accepted')}
                disabled={actionLoading}
                className="flex-1 min-w-[120px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept Invitation
              </button>
              <button
                onClick={() => handleResponse('tentative')}
                disabled={actionLoading}
                className="flex-1 min-w-[120px] py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <HelpCircle className="w-4 h-4" /> Tentative / Maybe
              </button>
              <button
                onClick={() => handleResponse('declined')}
                disabled={actionLoading}
                className="flex-1 min-w-[120px] py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <XCircle className="w-4 h-4" /> Decline
              </button>
            </div>
          </div>
        )}

        {/* Participants Table / List */}
        <div className="space-y-4 pt-4 border-t border-slate-800">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Participants ({appointment.participants?.length || 0})
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Organizer Item */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-brand-600/20 text-brand-400 flex items-center justify-center font-bold text-xs">
                  {appointment.organizer_name?.charAt(0) || 'O'}
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{appointment.organizer_name}</div>
                  <div className="text-[10px] text-slate-400">{appointment.organizer_email}</div>
                </div>
              </div>
              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-full">
                Organizer
              </span>
            </div>

            {/* Invited Participants */}
            {appointment.participants?.map((p, idx) => (
              <div key={idx} className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-bold text-xs">
                    {p.name?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{p.name}</div>
                    <div className="text-[10px] text-slate-400">{p.email}</div>
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Google Map Embedding */}
        {loc.name && (
          <div className="space-y-2 pt-4 border-t border-slate-800">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Map Preview</h3>
            <div className="h-60 w-full bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden relative flex flex-col items-center justify-center text-center p-4">
              <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
              <div className="relative z-10 space-y-3">
                <div className="inline-flex p-3 bg-brand-600/20 border border-brand-500/40 rounded-full text-brand-400">
                  <MapPin className="w-6 h-6 animate-bounce" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{loc.name}</h4>
                  <p className="text-xs text-slate-400">{loc.address}</p>
                </div>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg transition"
                >
                  Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
