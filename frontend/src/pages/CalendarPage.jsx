import React, { useState, useEffect } from 'react';
import { CalendarView } from '../components/calendar/CalendarView';
import api from '../services/api';

export const CalendarPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all'); // all, organized, invited, pending
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppts = async () => {
      setLoading(true);
      try {
        const res = await api.get('/api/appointments', { params: { role: roleFilter } });
        setAppointments(res.data);
      } catch (err) {
        console.error("Failed to load calendar appointments:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAppts();
  }, [roleFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Interactive Calendar</h1>
          <p className="text-xs text-slate-400">View and manage all your scheduled appointments</p>
        </div>

        {/* Role Filters */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          {[
            { id: 'all', label: 'All Appointments' },
            { id: 'organized', label: 'Organized by Me' },
            { id: 'invited', label: 'Invited' },
            { id: 'pending', label: 'Pending Response' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setRoleFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                roleFilter === f.id
                  ? 'bg-brand-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          Loading calendar events...
        </div>
      ) : (
        <CalendarView appointments={appointments} />
      )}
    </div>
  );
};
