import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Plus, RefreshCcw, Sparkles, Trash2 } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading, ScoreBadge } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { cn } from '../lib/utils.js';

const emptyForm = { title: '', company: '', location: '', description: '' };

const JobMatcher = () => {
  const { toast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [selectedId, setSelectedId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [jobRes, analysisRes] = await Promise.all([
        api.get('/jobs'),
        api.get('/analyses', { params: { limit: 100 } })
      ]);
      setJobs(jobRes.data.jobs);
      setAnalyses(analysisRes.data.analyses);
      setSelectedId((current) => current || jobRes.data.jobs[0]?.id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createJob = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/jobs', form);
      setJobs((items) => [data.job, ...items]);
      setSelectedId(data.job.id);
      setForm(emptyForm);
      setShowForm(false);
      toast('Job description saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (jobId, endpoint, label) => {
    setAction(`${jobId}-${endpoint}`);
    try {
      const { data } = await api.post(`/jobs/${jobId}/${endpoint}`, {});
      setAnalyses((items) => [data.analysis, ...items]);
      toast(`${label} complete`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setAction('');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this job description and related analyses?')) return;
    try {
      await api.delete(`/jobs/${id}`);
      setJobs((items) => items.filter((job) => job.id !== id));
      setAnalyses((items) => items.filter((item) => item.job?._id !== id && item.job !== id));
      toast('Job deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const selected = jobs.find((job) => job.id === selectedId);
  const selectedAnalyses = useMemo(() => analyses.filter((analysis) => (analysis.job?._id || analysis.job) === selectedId), [analyses, selectedId]);
  const latestMatch = selectedAnalyses.find((analysis) => analysis.analysisType === 'job_match');
  const latestGap = selectedAnalyses.find((analysis) => analysis.analysisType === 'skill_gap');

  if (loading) return <Loading label="Loading job descriptions..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">AI Job Matcher</h1><p className="text-sm text-slate-500 dark:text-slate-400">Paste job descriptions, compare them with your latest resume, and uncover skill gaps.</p></div>
        <div className="flex gap-2"><button className="btn-secondary" onClick={load}><RefreshCcw className="h-4 w-4" /> Refresh</button><button className="btn-primary" onClick={() => setShowForm((value) => !value)}><Plus className="h-4 w-4" /> Add job</button></div>
      </div>

      {showForm && (
        <form onSubmit={createJob} className="card grid gap-4 p-5 md:grid-cols-2">
          <div><label className="label">Job title *</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Frontend Developer" /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">Company</label><input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div><div><label className="label">Location</label><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div></div>
          <div className="md:col-span-2"><label className="label">Job description *</label><textarea className="input min-h-40" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Paste the full job description here..." /></div>
          <div className="md:col-span-2 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save job'}</button></div>
        </form>
      )}

      <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Saved jobs</h2>
          {jobs.length ? (
            <div className="space-y-2">
              {jobs.map((job) => (
                <button key={job.id} onClick={() => setSelectedId(job.id)} className={cn('w-full rounded-xl border p-4 text-left transition', selectedId === job.id ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10' : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate font-semibold">{job.title}</p><p className="mt-1 text-xs text-slate-500">{job.company || 'Company not specified'} • {job.location || 'Remote/Onsite'}</p></div>
                    <span onClick={(e) => { e.stopPropagation(); remove(job.id); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></span>
                  </div>
                </button>
              ))}
            </div>
          ) : <EmptyState title="No jobs saved" description="Add a job description to start matching it against your resume." />}
        </div>

        <div className="space-y-6">
          {selected ? (
            <>
              <div className="card p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div><div className="flex items-center gap-2 text-brand-600"><BriefcaseBusiness className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wide">Selected job</span></div><h2 className="mt-2 text-xl font-bold">{selected.title}</h2><p className="mt-1 text-sm text-slate-500">{selected.company} {selected.location ? `• ${selected.location}` : ''}</p></div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-primary" disabled={!!action} onClick={() => runAction(selected.id, 'match', 'Job match')}><SparklesIcon /> {action === `${selected.id}-match` ? 'Matching...' : 'Match resume'}</button>
                    <button className="btn-secondary" disabled={!!action} onClick={() => runAction(selected.id, 'skill-gap', 'Skill gap analysis')}>{action === `${selected.id}-skill-gap` ? 'Analyzing...' : 'Skill gap'}</button>
                  </div>
                </div>
                <p className="mt-5 line-clamp-6 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-white/5 dark:text-slate-300">{selected.description}</p>
              </div>

              {latestMatch && <MatchReport analysis={latestMatch} />}
              {latestGap && <SkillGapReport analysis={latestGap} />}
              {!latestMatch && !latestGap && <div className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">Run matching or skill gap analysis for this job. Your latest uploaded resume is used automatically.</div>}
            </>
          ) : <EmptyState title="Select a job" description="Choose a saved job description to view match results." />}
        </div>
      </div>
    </div>
  );
};

const SparklesIcon = () => <Sparkles className="h-4 w-4" />;

const MatchReport = ({ analysis }) => {
  const payload = analysis.payload || {};
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-semibold">Job compatibility</h3><p className="mt-1 text-xs text-slate-500">Estimated match based on AI analysis of your latest resume.</p></div><ScoreBadge score={analysis.compatibilityScore} /></div>
      <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{analysis.summary}</p>
      {typeof payload.semanticScore === 'number' && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Semantic similarity score: <span className="font-semibold text-slate-700 dark:text-slate-200">{payload.semanticScore}%</span></p>}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <ChipList title="Matched skills" items={analysis.matchedSkills || payload.matchedSkills || []} good />
        <ChipList title="Missing skills" items={analysis.missingSkills || payload.missingSkills || []} bad />
      </div>
      {payload.whySuitable?.length > 0 && <div className="mt-5"><h4 className="mb-2 text-sm font-semibold">Why this job may be suitable</h4><ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">{payload.whySuitable.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
      <div className="mt-5"><h4 className="mb-2 text-sm font-semibold">Recommendations</h4><RecommendationList items={analysis.recommendations} /></div>
    </div>
  );
};

const SkillGapReport = ({ analysis }) => {
  const payload = analysis.payload || {};
  const roadmap = payload.roadmap || analysis.recommendations || [];
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-semibold">Skill gap roadmap</h3><p className="mt-1 text-xs text-slate-500">Personalized learning plan generated from the job requirements.</p></div><ScoreBadge score={analysis.compatibilityScore} /></div>
      <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{analysis.summary}</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <ChipList title="Skills you have" items={analysis.matchedSkills || payload.matchedSkills || []} good />
        <ChipList title="Skills to learn" items={analysis.missingSkills || payload.missingSkills || []} bad />
      </div>
      <div className="mt-6 space-y-4">
        {roadmap.map((phase, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-2"><span className="badge bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">Phase {index + 1}</span><h4 className="font-semibold">{phase.title || phase.phase || 'Learning phase'}</h4>{phase.duration && <span className="text-xs text-slate-500">{phase.duration}</span>}</div>
            {phase.topics?.length > 0 && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><strong>Topics:</strong> {phase.topics.join(', ')}</p>}
            {phase.projects?.length > 0 && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300"><strong>Projects:</strong> {phase.projects.join(', ')}</p>}
            {phase.resources?.length > 0 && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400"><strong>Resources:</strong> {phase.resources.join(', ')}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

const ChipList = ({ title, items, good, bad }) => (
  <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/5">
    <h4 className="mb-2 text-sm font-semibold">{title}</h4>
    <div className="flex flex-wrap gap-2">{items.length ? items.map((item) => <span key={item} className={`badge ${good ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}>{item}</span>) : <span className="text-sm text-slate-500">None detected</span>}</div>
  </div>
);

const RecommendationList = ({ items = [] }) => items.length ? (
  <div className="space-y-2">{items.map((item, index) => <div key={index} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-white/10"><span className="badge bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">{item.priority || 'medium'}</span><p className="mt-2 font-medium">{item.area}</p><p className="mt-1 text-slate-600 dark:text-slate-300">{item.suggestion}</p></div>)}</div>
) : <p className="text-sm text-slate-500">No recommendations returned.</p>;

export default JobMatcher;
