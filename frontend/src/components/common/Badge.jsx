import React from 'react';

export const StatusBadge = ({ status }) => {
  const s = (status || 'pending').toLowerCase();
  
  const styles = {
    accepted: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    declined: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    tentative: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    cancelled: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  };

  const labels = {
    accepted: 'Accepted',
    pending: 'Pending',
    declined: 'Declined',
    tentative: 'Tentative / Maybe',
    cancelled: 'Cancelled'
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[s] || styles.pending}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {labels[s] || s}
    </span>
  );
};
