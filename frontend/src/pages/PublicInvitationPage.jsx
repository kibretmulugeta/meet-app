import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, CheckCircle2, XCircle, HelpCircle, Navigation, Calendar as CalendarIcon } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import api from '../services/api';
import { StatusBadge } from '../components/common/Badge';

export const PublicInvitationPage = () => {
  const { token } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [submittedStatus, setSubmittedStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchPublicInvitation = async () => {
      try {
        const res = await api.get(`/api/appointments/public/invitation/${token}`);
        setAppointment(res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPublicInvitation();
  }, [token]);

  const handleRespond = async (status) => {
    setSubmitting(true);
    try {
      await api.post(`/api/appointments/public/invitation/${token}/respond`, { status }, {
        params: { email: guestEmail }
      });
      setSubmittedStatus(status);
    } catch (err) {
      alert(`Response error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-slate-400">
        Loading invitation...
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-4 max-w-md">
          <h2 className="text-xl font-bold text-rose-400">Invalid Invitation Link</h2>
          <p className="text-xs text-slate-400">This appointment invitation could not be found or has expired.</p>
          <Link to="/" className="inline-block px-5 py-2.5 bg-brand-600 text-white font-bold text-xs rounded-xl">
            Go to Home Page
          </Link>
        </div>
      </div>
    );
  }

  const startDt = parseISO(appointment.start_time);
  const endDt = parseISO(appointment.end_time);
  const loc = appointment.location || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2 border-b border-slate-800 pb-6">
          <div className="inline-flex p-3 bg-brand-600/20 text-brand-400 rounded-2xl mb-2">
            <CalendarIcon className="w-8 h-8" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
            Appointment Invitation
          </span>
          <h1 className="text-2xl md:text-3xl font-black text-white">{appointment.title}</h1>
          <p className="text-xs text-slate-300">
            Invited by <strong className="text-white">{appointment.organizer_name}</strong>
          </p>
        </div>

        {/* Appointment Details */}
        <div className="space-y-3 bg-slate-950 border border-slate-800/80 p-4 rounded-2xl text-xs">
          {appointment.description && (
            <p className="text-slate-300 pb-2 border-b border-slate-800">{appointment.description}</p>
          )}

          <div className="flex items-center gap-2 text-slate-200">
            <Calendar className="w-4 h-4 text-brand-400" />
            <span><strong>Date:</strong> {format(startDt, 'EEEE, MMMM d, yyyy')}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-200">
            <Clock className="w-4 h-4 text-brand-400" />
            <span><strong>Time:</strong> {format(startDt, 'hh:mm a')} - {format(endDt, 'hh:mm a')}</span>
          </div>

          {loc.name && (
            <div className="flex items-start justify-between gap-2 text-slate-200 pt-2 border-t border-slate-800">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong>Location: {loc.name}</strong>
                  <div className="text-[11px] text-slate-400">{loc.address}</div>
                </div>
              </div>
              {loc.google_maps_url && (
                <a
                  href={loc.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-lg text-[10px] shrink-0"
                >
                  Map Directions
                </a>
              )}
            </div>
          )}
        </div>

        {/* Response Section */}
        {submittedStatus ? (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-2xl text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-bold">Response Recorded!</h3>
            <p className="text-xs text-slate-300">
              You marked your response as <strong className="uppercase">{submittedStatus}</strong>. The organizer has been notified.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Your Email Address (Optional verification)
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="enter your email..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleRespond('accepted')}
                disabled={submitting}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept
              </button>
              <button
                onClick={() => handleRespond('tentative')}
                disabled={submitting}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <HelpCircle className="w-4 h-4" /> Maybe
              </button>
              <button
                onClick={() => handleRespond('declined')}
                disabled={submitting}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <XCircle className="w-4 h-4" /> Decline
              </button>
            </div>
          </div>
        )}

        <div className="text-center pt-2">
          <Link to="/register" className="text-xs font-semibold text-brand-400 hover:underline">
            Create a Scheduler account to manage all your appointments
          </Link>
        </div>
      </div>
    </div>
  );
};
