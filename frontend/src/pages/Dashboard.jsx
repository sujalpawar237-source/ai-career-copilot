import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BriefcaseBusiness, FileSearch, MessageSquareText, TrendingUp, UserRoundCheck } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading, ScoreBadge } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';

const colors = ['#3b62f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dashboard');
      setData(data);
    } catch (err) {
      setError(err.message);
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loading label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const { stats, mostMatchedSkills, missingSkills, scoreTrend, recentAnalyses, recentInterviews, interviewProgress } = data;
  const hasData = stats.resumesAnalyzed || stats.resumesUploaded || stats.jobDescriptionsAnalyzed || stats.jobDescriptionsSaved || stats.interviewSessions;

  if (!hasData) {
    return <EmptyState title="Your dashboard is ready" description="Upload a resume, add a job description, or start interview preparation to see analytics here." />;
  }

  const typeData = Object.entries(stats.analysesByType || {}).map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">Dashboard</h1><p className="text-sm text-slate-500 dark:text-slate-400">Track resume quality, job matches, skills, and interview progress.</p></div>
        <button className="btn-secondary" onClick={load}>Refresh</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Resumes analyzed', value: stats.resumesAnalyzed, icon: FileSearch },
          { label: 'Average score', value: stats.averageCompatibilityScore === null ? '—' : `${stats.averageCompatibilityScore}%`, icon: TrendingUp },
          { label: 'Jobs matched', value: stats.jobDescriptionsAnalyzed, icon: BriefcaseBusiness },
          { label: 'Interview sessions', value: stats.interviewSessions, icon: UserRoundCheck }
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card p-5">
            <div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-500 dark:text-slate-400">{label}</p><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><Icon className="h-4 w-4" /></div></div>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Compatibility score trend</h2>
          {scoreTrend.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#3b62f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">Run a resume or job analysis to see trends.</p>}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Analysis types</h2>
          {typeData.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typeData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {typeData.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">No analyses yet.</p>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkillChart title="Most matched skills" data={mostMatchedSkills} empty="No matched skills yet." />
        <SkillChart title="Missing skills" data={missingSkills} empty="No missing skills detected yet." />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Recent analyses</h2>
          <div className="space-y-3">
            {recentAnalyses.length ? recentAnalyses.map((analysis) => (
              <div key={analysis.id} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="badge bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{analysis.type.replaceAll('_', ' ')}</span><ScoreBadge score={analysis.compatibilityScore} /></div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{analysis.summary || 'No summary available.'}</p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(analysis.createdAt).toLocaleString()}</p>
                </div>
              </div>
            )) : <p className="text-sm text-slate-500">No recent analyses.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Interview progress</h2><MessageSquareText className="h-4 w-4 text-brand-600" /></div>
          <div className="mb-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><p className="text-xl font-bold">{interviewProgress.total}</p><p className="text-xs text-slate-500">Sessions</p></div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><p className="text-xl font-bold">{interviewProgress.completed}</p><p className="text-xs text-slate-500">Completed</p></div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><p className="text-xl font-bold">{interviewProgress.averageScore ?? '—'}</p><p className="text-xs text-slate-500">Avg score</p></div>
          </div>
          <div className="space-y-3">
            {recentInterviews.length ? recentInterviews.map((session) => (
              <div key={session.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-white/10">
                <div><p className="text-sm font-medium">{session.title}</p><p className="text-xs text-slate-500">{session.type} • {session.status.replaceAll('_', ' ')}</p></div>
                <ScoreBadge score={session.overallScore} />
              </div>
            )) : <p className="text-sm text-slate-500">No interview sessions yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

const SkillChart = ({ title, data, empty }) => (
  <div className="card p-5">
    <h2 className="mb-4 font-semibold">{title}</h2>
    {data.length ? (
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="skill" width={110} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" fill="#3b62f6" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    ) : <p className="py-14 text-center text-sm text-slate-500">{empty}</p>}
  </div>
);

export default Dashboard;
