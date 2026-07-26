import React, { useState } from 'react';
import { User, Mail, Phone, Globe, Bell, CheckCircle2, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ProfilePage = () => {
  const { user, updateUserProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');

  // Notification Toggles
  const [emailNotif, setEmailNotif] = useState(user?.notification_prefs?.email ?? true);
  const [smsNotif, setSmsNotif] = useState(user?.notification_prefs?.sms ?? true);
  const [inAppNotif, setInAppNotif] = useState(user?.notification_prefs?.in_app ?? true);

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');

    try {
      await updateUserProfile({
        full_name: fullName,
        phone_number: phoneNumber,
        timezone,
        avatar_url: avatarUrl,
        notification_prefs: {
          email: emailNotif,
          sms: smsNotif,
          in_app: inAppNotif
        }
      });
      setSuccessMsg('Account settings updated successfully!');
    } catch (err) {
      alert(`Failed to update profile: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">Account & Notification Settings</h1>
        <p className="text-xs text-slate-400">Configure your user profile, timezone, and delivery channels</p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Profile Card */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <User className="w-5 h-5 text-brand-400" />
            User Information
          </h3>

          <div className="flex items-center gap-4">
            <img
              src={avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
              alt="Avatar"
              className="w-16 h-16 rounded-2xl object-cover bg-slate-800 border border-slate-700"
            />
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">{user?.email}</div>
              <div className="text-xs text-slate-400 capitalize">Account Provider: {user?.provider || 'Email'}</div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Phone Number (Required for SMS Alerts)
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 555 123 4567"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
              >
                <option value="UTC">UTC (Universal Coordinated Time)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Africa/Addis_Ababa">Africa/Addis_Ababa (EAT)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notification Preferences Card */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4">
          <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-400" />
            Notification Preferences
          </h3>

          <div className="space-y-3 divide-y divide-slate-800/80">
            <div className="flex items-center justify-between pt-2">
              <div>
                <h4 className="text-sm font-bold text-white">Email Notifications</h4>
                <p className="text-xs text-slate-400">Receive invitation & status updates via Email</p>
              </div>
              <input
                type="checkbox"
                checked={emailNotif}
                onChange={(e) => setEmailNotif(e.target.checked)}
                className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <h4 className="text-sm font-bold text-white">SMS Notifications</h4>
                <p className="text-xs text-slate-400">Receive instant SMS alerts on your mobile phone</p>
              </div>
              <input
                type="checkbox"
                checked={smsNotif}
                onChange={(e) => setSmsNotif(e.target.checked)}
                className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <h4 className="text-sm font-bold text-white">In-App Notifications</h4>
                <p className="text-xs text-slate-400">Show notification badges in application top header</p>
              </div>
              <input
                type="checkbox"
                checked={inAppNotif}
                onChange={(e) => setInAppNotif(e.target.checked)}
                className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
