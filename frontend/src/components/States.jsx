import { Loader2 } from 'lucide-react';

export const Loading = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500 dark:text-slate-400">
    <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
    {label}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="card flex flex-col items-center gap-3 p-8 text-center">
    <p className="text-sm text-red-600 dark:text-red-300">{message}</p>
    {onRetry && <button className="btn-secondary" onClick={onRetry}>Try again</button>}
  </div>
);

export const EmptyState = ({ title, description, action }) => (
  <div className="card flex flex-col items-center gap-3 p-10 text-center">
    <h3 className="text-lg font-semibold">{title}</h3>
    <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
    {action}
  </div>
);

export const ScoreBadge = ({ score }) => {
  if (score === null || score === undefined) return <span className="badge bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">N/A</span>;
  const color = score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : score >= 60 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300';
  return <span className={`badge ${color}`}>{score}%</span>;
};
