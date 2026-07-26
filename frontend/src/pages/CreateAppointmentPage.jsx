import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  UserPlus, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  ArrowLeft,
  X,
  Search,
  Check
} from 'lucide-react';
import { format, addHours, parseISO } from 'date-fns';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GoogleMapPicker } from '../components/maps/GoogleMapPicker';

export const CreateAppointmentPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [location, setLocation] = useState(null);
  
  // Participant State
  const [participants, setParticipants] = useState([]);
  const [contactQuery, setContactQuery] = useState('');
  const [contactSearchResults, setContactSearchResults] = useState([]);
  const [customEmail, setCustomEmail] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customName, setCustomName] = useState('');

  // Conflict Detection State
  const [conflictWarning, setConflictWarning] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Contact Search debouncer
  useEffect(() => {
    const searchContacts = async () => {
      if (!contactQuery.trim()) {
        setContactSearchResults([]);
        return;
      }
      try {
        const res = await api.get('/api/contacts/search', { params: { q: contactQuery } });
        setContactSearchResults(res.data);
      } catch (err) {
        console.error("Failed to search contacts:", err);
      }
    };

    const timer = setTimeout(searchContacts, 300);
    return () => clearTimeout(timer);
  }, [contactQuery]);

  // Real-Time Conflict Detection Check
  useEffect(() => {
    const checkConflict = async () => {
      if (!date || !startTime || !endTime) return;
      try {
        const startISO = `${date}T${startTime}:00Z`;
        const endISO = `${date}T${endTime}:00Z`;

        const res = await api.post('/api/appointments/check-conflict', {
          start_time: startISO,
          end_time: endISO
        });

        if (res.data.has_conflict) {
          setConflictWarning(res.data.conflicting_appointments[0]);
        } else {
          setConflictWarning(null);
        }
      } catch (err) {
        console.error("Conflict check error:", err);
      }
    };

    checkConflict();
  }, [date, startTime, endTime]);

  const handleAddParticipant = (p) => {
    if (participants.some(existing => existing.email?.toLowerCase() === p.email?.toLowerCase())) {
      return;
    }
    setParticipants([...participants, p]);
    setContactQuery('');
  };

  const handleAddCustomParticipant = (e) => {
    e.preventDefault();
    if (!customEmail) return;
    handleAddParticipant({
      name: customName || customEmail.split('@')[0],
      email: customEmail,
      phone: customPhone,
      has_account: false
    });
    setCustomEmail('');
    setCustomPhone('');
    setCustomName('');
  };

  const handleRemoveParticipant = (email) => {
    setParticipants(participants.filter(p => p.email !== email));
  };

  const handleSubmitAppointment = async () => {
    setSubmitting(true);
    setError('');

    const startISO = `${date}T${startTime}:00Z`;
    const endISO = `${date}T${endTime}:00Z`;

    try {
      const payload = {
        title,
        description,
        start_time: startISO,
        end_time: endISO,
        timezone,
        location: location || {
          name: "Virtual / Custom Location",
          address: "Online Meeting",
          latitude: 0,
          longitude: 0,
          google_maps_url: ""
        },
        participants: participants.map(p => ({
          name: p.name,
          email: p.email,
          phone: p.phone
        }))
      };

      const res = await api.post('/api/appointments', payload);
      navigate(`/appointments/${res.data.id}`);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-black text-white tracking-tight">Create Appointment</h1>
        <p className="text-sm text-slate-400">Follow the simple steps to schedule and invite participants</p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-2xl">
        {[
          { num: 1, label: 'Details' },
          { num: 2, label: 'Date & Time' },
          { num: 3, label: 'Location' },
          { num: 4, label: 'Participants' },
          { num: 5, label: 'Review' }
        ].map((s) => (
          <div key={s.num} className="flex items-center gap-2">
            <button
              onClick={() => s.num < step && setStep(s.num)}
              disabled={s.num > step}
              className={`w-8 h-8 rounded-full text-xs font-black flex items-center justify-center transition ${
                step === s.num
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/40 ring-2 ring-brand-400/50'
                  : step > s.num
                  ? 'bg-emerald-600 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {step > s.num ? <Check className="w-4 h-4" /> : s.num}
            </button>
            <span className={`hidden md:inline text-xs font-bold ${step === s.num ? 'text-white' : 'text-slate-500'}`}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-2xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* STEP 1: APPOINTMENT DETAILS */}
      {step === 1 && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Step 1: Appointment Details
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Appointment Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Project Discussion & Architecture Review"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Description / Agenda Notes (Optional)
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Discuss AI project roadmap, tech stack selection, and milestone targets."
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => title.trim() ? setStep(2) : setError('Please enter an appointment title.')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
            >
              Continue to Date & Time <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DATE & TIME */}
      {step === 2 && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Step 2: Date, Time & Timezone
          </h3>

          {conflictWarning && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-2xl text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                Schedule Conflict Warning!
              </div>
              <p>
                You already have an appointment scheduled (<strong>{conflictWarning.title}</strong>) during this time window. You may continue or adjust your time.
              </p>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Select Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-brand-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-brand-500 transition"
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Africa/Addis_Ababa">Africa/Addis_Ababa (EAT)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Start Time *
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-brand-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                End Time *
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-brand-500 transition"
              />
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
            >
              Continue to Location <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: LOCATION */}
      {step === 3 && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Step 3: Google Maps Location Selection
          </h3>

          <GoogleMapPicker value={location} onChange={setLocation} />

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
            >
              Continue to Participants <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: PARTICIPANTS */}
      {step === 4 && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Step 4: Select & Invite Participants
          </h3>

          {/* Selected Participants List */}
          {participants.length > 0 && (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Invited Participants ({participants.length})
              </label>
              <div className="flex flex-wrap gap-2">
                {participants.map((p) => (
                  <div
                    key={p.email}
                    className="flex items-center gap-2 px-3 py-1.5 bg-brand-950/80 border border-brand-500/30 rounded-xl text-xs text-white"
                  >
                    <span className="font-semibold">{p.name} ({p.email})</span>
                    <button
                      onClick={() => handleRemoveParticipant(p.email)}
                      className="text-slate-400 hover:text-rose-400 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search Contacts */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              Search Contacts or Registered Users
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={contactQuery}
                onChange={(e) => setContactQuery(e.target.value)}
                placeholder="Type contact name, email or phone number..."
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition text-xs"
              />
            </div>

            {contactSearchResults.length > 0 && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-2 max-h-48 overflow-y-auto divide-y divide-slate-800">
                {contactSearchResults.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => handleAddParticipant(c)}
                    className="p-2.5 hover:bg-slate-900 cursor-pointer rounded-lg flex items-center justify-between transition"
                  >
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        {c.name}
                        {c.has_account && (
                          <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-emerald-500/10 text-emerald-400 rounded">
                            Scheduler Account
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">{c.email} {c.phone && `• ${c.phone}`}</div>
                    </div>
                    <UserPlus className="w-4 h-4 text-brand-400" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Manual Participant */}
          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-2xl space-y-3">
            <h4 className="text-xs font-bold text-slate-300">Or Add Participant Manually</h4>
            <form onSubmit={handleAddCustomParticipant} className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Full Name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
              />
              <input
                type="email"
                placeholder="Email Address *"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                required
                className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Phone Number (SMS)"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-lg shrink-0 transition"
                >
                  Add
                </button>
              </div>
            </form>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => setStep(5)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
            >
              Review Appointment <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: REVIEW & CONFIRM */}
      {step === 5 && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
          <h3 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Step 5: Review & Send Invitation
          </h3>

          <div className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-brand-400">Title</span>
              <h2 className="text-xl font-bold text-white">{title}</h2>
              {description && <p className="text-xs text-slate-400 mt-1">{description}</p>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <CalendarIcon className="w-4 h-4 text-brand-400 shrink-0" />
                <span><strong>Date:</strong> {date}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Clock className="w-4 h-4 text-brand-400 shrink-0" />
                <span><strong>Time:</strong> {startTime} - {endTime} ({timezone})</span>
              </div>
              {location?.name && (
                <div className="flex items-center gap-2 text-slate-300 sm:col-span-2">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Location:</strong> {location.name} - {location.address}</span>
                </div>
              )}
            </div>

            <div className="border-t border-slate-800/80 pt-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Invited Participants ({participants.length})</span>
              {participants.length === 0 ? (
                <p className="text-xs text-slate-500 mt-1">No participants added (Solo Appointment)</p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {participants.map(p => (
                    <div key={p.email} className="text-xs text-slate-300 flex items-center justify-between">
                      <span>• <strong>{p.name}</strong> ({p.email})</span>
                      <span className="text-[10px] text-slate-500">Channels: Email {p.phone && '+ SMS'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={handleSubmitAppointment}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-sm rounded-xl shadow-xl transition transform hover:scale-[1.02]"
            >
              {submitting ? 'Creating & Sending...' : 'Confirm & Create Appointment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
