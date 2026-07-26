import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Search, RefreshCw, CheckCircle, Mail, Phone } from 'lucide-react';
import api from '../services/api';
import { Modal } from '../components/common/Modal';

export const ContactsPage = () => {
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Contact form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [syncingGoogle, setSyncingGoogle] = useState(false);

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/contacts/search', { params: { q: searchQuery } });
      setContacts(res.data);
    } catch (err) {
      console.error("Failed to fetch contacts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [searchQuery]);

  const handleCreateContact = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/contacts', { name, email, phone });
      setIsModalOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      fetchContacts();
    } catch (err) {
      alert(`Error creating contact: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncGoogle = async () => {
    const token = prompt("Enter Google OAuth Access Token for Google Contacts People API sync:");
    if (!token) return;
    setSyncingGoogle(true);
    try {
      const res = await api.post('/api/contacts/sync-google', null, { params: { google_access_token: token } });
      alert(res.data.message);
      fetchContacts();
    } catch (err) {
      alert(`Google sync error: ${err.message}`);
    } finally {
      setSyncingGoogle(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Contacts Directory</h1>
          <p className="text-xs text-slate-400">Manage participants, coworkers, and Google Contacts</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncGoogle}
            disabled={syncingGoogle}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 text-brand-400 ${syncingGoogle ? 'animate-spin' : ''}`} />
            Sync Google Contacts
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-brand-600/30 transition"
          >
            <UserPlus className="w-4 h-4" />
            Add Contact
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search contacts by name, email, or phone number..."
          className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition text-xs"
        />
      </div>

      {/* Contacts List Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading contacts...</div>
      ) : contacts.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-slate-900/50 border border-slate-800 rounded-3xl">
          <Users className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold">No contacts found.</p>
          <p className="text-xs text-slate-500 mt-1">Add a new contact or sync your Google Contacts.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => (
            <div key={c.id} className="p-4 bg-slate-900 border border-slate-800 hover:border-brand-500/30 rounded-2xl space-y-3 transition">
              <div className="flex items-center gap-3">
                <img
                  src={c.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.email || c.name}`}
                  alt={c.name}
                  className="w-10 h-10 rounded-xl object-cover bg-slate-800"
                />
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-1.5">
                    {c.name}
                    {c.has_account && (
                      <span className="px-1.5 py-0.5 text-[9px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                        Account
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 capitalize">Source: {c.source || 'manual'}</span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
                {c.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                    <span className="truncate">{c.email}</span>
                  </div>
                )}
                {c.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{c.phone}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Contact Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Contact">
        <form onSubmit={handleCreateContact} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@example.com"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Phone Number (For SMS Invitations)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 123 4567"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-lg"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
