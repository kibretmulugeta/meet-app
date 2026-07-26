import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  PlusCircle, 
  Users, 
  Bell, 
  UserCog 
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';

export const Sidebar = () => {
  const { unreadCount } = useNotifications();

  const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'Calendar', path: '/calendar', icon: CalendarIcon },
    { label: 'Create Appointment', path: '/create', icon: PlusCircle },
    { label: 'Contacts', path: '/contacts', icon: Users },
    { label: 'Notifications', path: '/notifications', icon: Bell, badge: unreadCount },
    { label: 'Profile Settings', path: '/profile', icon: UserCog },
  ];

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800/80 shrink-0 hidden lg:block p-4 space-y-6">
      <div className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-brand-600/15 text-brand-400 border border-brand-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </div>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-black bg-brand-600 text-white rounded-full">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Pro tip panel */}
      <div className="p-4 bg-slate-900 border border-slate-800/80 rounded-2xl space-y-2">
        <h5 className="text-xs font-bold text-white">📅 Fast Scheduling</h5>
        <p className="text-[11px] text-slate-400">
          Search contacts and Google Maps places to automatically dispatch Email & SMS invitations!
        </p>
      </div>
    </aside>
  );
};
