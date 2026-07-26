import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Clock, Calendar, MessageSquare } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useNotifications } from '../context/NotificationContext';

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Notification Center</h1>
          <p className="text-xs text-slate-400">Track appointment invitations, status updates, and reminders</p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="px-4 py-2 bg-brand-600/20 hover:bg-brand-600/30 text-brand-400 border border-brand-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-slate-900 border border-slate-800 rounded-3xl space-y-2">
          <Bell className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-sm font-semibold">Your notification inbox is clean.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl divide-y divide-slate-800 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markAsRead(n.id);
                if (n.related_appointment_id) {
                  navigate(`/appointments/${n.related_appointment_id}`);
                }
              }}
              className={`p-4 hover:bg-slate-800/40 cursor-pointer transition flex items-start gap-4 ${
                !n.is_read ? 'bg-brand-950/20' : ''
              }`}
            >
              <div className={`p-2.5 rounded-xl shrink-0 ${!n.is_read ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                <Bell className="w-5 h-5" />
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{n.title}</h4>
                  <span className="text-[10px] text-slate-500">
                    {format(parseISO(n.created_at), 'MMM d, hh:mm a')}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
