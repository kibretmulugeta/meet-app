import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Calendar, User, LogOut, Plus, Settings, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';

export const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 md:px-8 py-3">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Logo / Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="p-2 bg-gradient-to-tr from-brand-600 to-indigo-500 rounded-xl shadow-lg shadow-brand-500/20 group-hover:scale-105 transition">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-white">
            Scheduler<span className="text-brand-500">.</span>
          </span>
        </Link>

        {/* Right Actions & User Profile */}
        <div className="flex items-center gap-3">
          {/* Quick Create Appointment CTA */}
          <Link
            to="/create"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-md shadow-brand-600/20 transition"
          >
            <Plus className="w-4 h-4" />
            New Appointment
          </Link>

          {/* Notification Bell Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowUserMenu(false);
              }}
              className="relative p-2.5 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl transition"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-black bg-rose-500 text-white rounded-full border-2 border-slate-950 animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 md:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-fade-in">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Notifications</h4>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-[11px] font-semibold text-brand-400 hover:text-brand-300 transition"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markAsRead(n.id);
                          if (n.related_appointment_id) {
                            navigate(`/appointments/${n.related_appointment_id}`);
                            setShowNotifications(false);
                          }
                        }}
                        className={`p-3.5 hover:bg-slate-800/50 cursor-pointer transition flex items-start gap-3 ${
                          !n.is_read ? 'bg-brand-950/30' : ''
                        }`}
                      >
                        <div className={`p-2 rounded-lg shrink-0 ${!n.is_read ? 'bg-brand-600/20 text-brand-400' : 'bg-slate-800 text-slate-400'}`}>
                          <Bell className="w-4 h-4" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="text-xs font-bold text-slate-100">{n.title}</div>
                          <div className="text-[11px] text-slate-400 line-clamp-2">{n.message}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <Link
                  to="/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="block text-center py-2.5 bg-slate-950 text-xs font-semibold text-brand-400 hover:text-brand-300 border-t border-slate-800 transition"
                >
                  View all notifications
                </Link>
              </div>
            )}
          </div>

          {/* User Profile Avatar Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2.5 p-1.5 pl-2 pr-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl transition"
            >
              <img
                src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
                alt={user?.full_name || 'User'}
                className="w-7 h-7 rounded-lg object-cover bg-slate-800"
              />
              <span className="hidden md:inline text-xs font-semibold text-slate-200 max-w-[120px] truncate">
                {user?.full_name || user?.email}
              </span>
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 p-1.5 animate-fade-in space-y-1">
                <div className="px-3 py-2 border-b border-slate-800 mb-1">
                  <div className="text-xs font-bold text-white truncate">{user?.full_name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
                </div>

                <Link
                  to="/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition"
                >
                  <Settings className="w-4 h-4 text-brand-400" />
                  Account Settings
                </Link>

                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
