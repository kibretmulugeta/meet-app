import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Plus 
} from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday, 
  parseISO,
  addDays,
  subDays
} from 'date-fns';
import { StatusBadge } from '../common/Badge';

export const CalendarView = ({ appointments = [], onSelectAppointment }) => {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // month, week, day, agenda

  const handlePrev = () => {
    if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(subDays(currentDate, 7));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const handleNext = () => {
    if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(addDays(currentDate, 7));
    else setCurrentDate(addDays(currentDate, 1));
  };

  // Month grid calculations
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const daysInMonthView = eachDayOfInterval({ start: startDate, end: endDate });

  // Week grid calculations
  const weekStart = startOfWeek(currentDate);
  const weekEnd = endOfWeek(currentDate);
  const daysInWeekView = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const getAppointmentsForDay = (day) => {
    return appointments.filter(apt => {
      try {
        const aptDate = parseISO(apt.start_time);
        return isSameDay(aptDate, day);
      } catch (e) {
        return false;
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header & View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrev}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition"
            >
              Today
            </button>
            <button
              onClick={handleNext}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
            {format(currentDate, viewMode === 'month' ? 'MMMM yyyy' : 'MMM dd, yyyy')}
          </h2>
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
          {['month', 'week', 'day', 'agenda'].map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 text-xs font-semibold capitalize rounded-lg transition ${
                viewMode === mode
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* MONTH VIEW */}
      {viewMode === 'month' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          {/* Days of week header */}
          <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950 text-center py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {/* Grid Cells */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-800/60 min-h-[500px]">
            {daysInMonthView.map((day, idx) => {
              const dayAppts = getAppointmentsForDay(day);
              const isCurrentMonth = isSameMonth(day, currentDate);

              return (
                <div
                  key={idx}
                  className={`p-2 min-h-[100px] flex flex-col justify-between transition ${
                    !isCurrentMonth ? 'bg-slate-950/40 text-slate-600' : 'bg-slate-900/50 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      isToday(day) ? 'bg-brand-600 text-white' : 'text-slate-300'
                    }`}>
                      {format(day, 'd')}
                    </span>
                  </div>

                  <div className="space-y-1.5 mt-2 flex-1">
                    {dayAppts.slice(0, 3).map(apt => (
                      <div
                        key={apt.id}
                        onClick={() => onSelectAppointment ? onSelectAppointment(apt) : navigate(`/appointments/${apt.id}`)}
                        className="p-1.5 bg-brand-950/80 border border-brand-500/30 hover:border-brand-400 rounded-lg cursor-pointer transition text-left group"
                      >
                        <div className="text-xs font-semibold text-brand-200 group-hover:text-white truncate">
                          {apt.title}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-brand-400" />
                          {format(parseISO(apt.start_time), 'hh:mm a')}
                        </div>
                      </div>
                    ))}
                    {dayAppts.length > 3 && (
                      <div className="text-[10px] font-medium text-slate-400 pl-1">
                        +{dayAppts.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === 'week' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950 text-center py-3">
            {daysInWeekView.map((day, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase">
                  {format(day, 'EEE')}
                </div>
                <div className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full ${
                  isToday(day) ? 'bg-brand-600 text-white' : 'text-slate-200'
                }`}>
                  {format(day, 'MMM d')}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-slate-800/60 min-h-[450px]">
            {daysInWeekView.map((day, idx) => {
              const dayAppts = getAppointmentsForDay(day);
              return (
                <div key={idx} className="p-2 space-y-2 bg-slate-900/50 hover:bg-slate-800/30">
                  {dayAppts.map(apt => (
                    <div
                      key={apt.id}
                      onClick={() => onSelectAppointment ? onSelectAppointment(apt) : navigate(`/appointments/${apt.id}`)}
                      className="p-2 bg-brand-950/80 border border-brand-500/30 rounded-xl cursor-pointer hover:border-brand-400 transition"
                    >
                      <div className="text-xs font-bold text-white truncate">{apt.title}</div>
                      <div className="text-[10px] text-brand-300 font-medium">
                        {format(parseISO(apt.start_time), 'hh:mm a')}
                      </div>
                      <div className="mt-1">
                        <StatusBadge status={apt.status} />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DAY VIEW */}
      {viewMode === 'day' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-brand-400" />
            Appointments for {format(currentDate, 'EEEE, MMMM d, yyyy')}
          </h3>

          {getAppointmentsForDay(currentDate).length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              No appointments scheduled for this day.
            </div>
          ) : (
            <div className="space-y-3">
              {getAppointmentsForDay(currentDate).map(apt => (
                <div
                  key={apt.id}
                  onClick={() => onSelectAppointment ? onSelectAppointment(apt) : navigate(`/appointments/${apt.id}`)}
                  className="p-4 bg-slate-950 border border-slate-800 hover:border-brand-500/40 rounded-xl cursor-pointer transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-white">{apt.title}</h4>
                      <StatusBadge status={apt.status} />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand-400" />
                        {format(parseISO(apt.start_time), 'hh:mm a')} - {format(parseISO(apt.end_time), 'hh:mm a')}
                      </span>
                      {apt.location?.name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          {apt.location.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AGENDA VIEW */}
      {viewMode === 'agenda' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white">Agenda & Upcoming List</h3>

          {appointments.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              No upcoming appointments found.
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map(apt => (
                <div
                  key={apt.id}
                  onClick={() => onSelectAppointment ? onSelectAppointment(apt) : navigate(`/appointments/${apt.id}`)}
                  className="p-4 bg-slate-950 border border-slate-800 hover:border-brand-500/40 rounded-xl cursor-pointer transition flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-brand-400">
                        {format(parseISO(apt.start_time), 'MMM d, yyyy @ hh:mm a')}
                      </span>
                      <StatusBadge status={apt.status} />
                    </div>
                    <h4 className="text-base font-bold text-white">{apt.title}</h4>
                    {apt.location?.name && (
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {apt.location.name} - {apt.location.address}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
