import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  PlusCircle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { format, parseISO, isToday } from 'date-fns';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/Badge';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/api/appointments?role=all');
      setAppointments(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRespond = async (id, status) => {
    try {
      await api.post(`/api/appointments/${id}/respond`, { status });
      fetchDashboardData();
    } catch (err) {
      alert(`Error updating response: ${err.message}`);
    }
  };

  const todayAppts = appointments.filter(a => {
    try {
      return isToday(parseISO(a.start_time));
    } catch (e) {
      return false;
    }
  });

  const pendingInvitations = appointments.filter(a => 
    a.participants?.some(p => (p.user_id === user?._id || p.email?.toLowerCase() === user?.email?.toLowerCase()) && p.status === 'pending')
  );

  const upcomingAppts = appointments.filter(a => a.status !== 'cancelled' && !isToday(parseISO(a.start_time)));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="p-6 md:p-8 bg-gradient-to-r from-brand-900 via-indigo-950 to-slate-900 border border-brand-500/20 rounded-3xl relative overflow-hidden shadow-2xl">
        <div className="relative z-10 space-y-3 max-w-2xl">
          <span className="px-3 py-1 text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 rounded-full inline-block">
            Dashboard Overview
          </span>
          <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0] || 'User'}! 👋
          </h1>
          <p className="text-sm text-slate-300">
            You have <strong className="text-white">{todayAppts.length} appointments</strong> scheduled for today and <strong className="text-amber-400">{pendingInvitations.length} pending invitations</strong> requiring your response.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to="/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-600/30 transition"
            >
              <PlusCircle className="w-4 h-4" />
              Schedule Appointment
            </Link>
            <Link
              to="/calendar"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs border border-slate-700 rounded-xl transition"
            >
              <Calendar className="w-4 h-4 text-brand-400" />
              View Full Calendar
            </Link>
          </div>
        </div>
      </div>

      {/* Pending Invitations Alert Card (If any) */}
      {pendingInvitations.length > 0 && (
        <div className="p-5 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Pending Invitations ({pendingInvitations.length})</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {pendingInvitations.map((inv) => (
              <div key={inv.id} className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-brand-400 font-semibold mb-1">
                    Invited by {inv.organizer_name}
                  </div>
                  <h4 className="text-sm font-bold text-white">{inv.title}</h4>
                  <div className="text-xs text-slate-400 mt-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-brand-400" />
                      {format(parseISO(inv.start_time), 'EEE, MMM d @ hh:mm a')}
                    </div>
                    {inv.location?.name && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {inv.location.name}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleRespond(inv.id, 'accepted')}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => handleRespond(inv.id, 'tentative')}
                    className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> Maybe
                  </button>
                  <button
                    onClick={() => handleRespond(inv.id, 'declined')}
                    className="flex-1 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Today's Schedule & Upcoming */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Today's Appointments */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-400" />
              Today's Schedule
            </h3>
            <span className="text-xs font-bold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full">
              {format(new Date(), 'MMM d, yyyy')}
            </span>
          </div>

          {todayAppts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <p className="text-sm">No appointments scheduled for today.</p>
              <Link to="/create" className="text-xs font-bold text-brand-400 hover:underline inline-block">
                + Schedule one now
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {todayAppts.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => navigate(`/appointments/${apt.id}`)}
                  className="p-4 bg-slate-950 border border-slate-800 hover:border-brand-500/40 rounded-2xl cursor-pointer transition flex items-center justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brand-400">
                        {format(parseISO(apt.start_time), 'hh:mm a')} - {format(parseISO(apt.end_time), 'hh:mm a')}
                      </span>
                      <StatusBadge status={apt.status} />
                    </div>
                    <h4 className="text-sm font-bold text-white group-hover:text-brand-300 transition">{apt.title}</h4>
                    {apt.location?.name && (
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {apt.location.name}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-600 group-hover:text-white group-hover:translate-x-1 transition" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              Upcoming Appointments
            </h3>
            <Link to="/calendar" className="text-xs font-semibold text-brand-400 hover:underline">
              View all
            </Link>
          </div>

          {upcomingAppts.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              No upcoming appointments.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAppts.slice(0, 5).map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => navigate(`/appointments/${apt.id}`)}
                  className="p-4 bg-slate-950 border border-slate-800 hover:border-brand-500/40 rounded-2xl cursor-pointer transition flex items-center justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-300">
                        {format(parseISO(apt.start_time), 'EEE, MMM d @ hh:mm a')}
                      </span>
                      <StatusBadge status={apt.status} />
                    </div>
                    <h4 className="text-sm font-bold text-white group-hover:text-brand-300 transition">{apt.title}</h4>
                    {apt.location?.name && (
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {apt.location.name}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-600 group-hover:text-white group-hover:translate-x-1 transition" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
