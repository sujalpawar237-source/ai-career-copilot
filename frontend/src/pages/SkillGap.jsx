import { useEffect, useState } from 'react';
import { GraduationCap, RefreshCcw } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading, ScoreBadge } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';

const SkillGap = () => {
  const { toast } = useToast();
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumeId, setResumeId] = useState('');
  const [jobId, setJobId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [resumeRes, jobRes] = await Promise.all([api.get('/resumes'), api.get('/jobs')]);
      setResumes(resumeRes.data.resumes);
      setJobs(jobRes.data.jobs);
      setResumeId((current) => current || resumeRes.data.resumes[0]?.id || '');
      setJobId((current) => current || jobRes.data.jobs[0]?.id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const analyze = async () => {
    if (!resumeId || !jobId) return toast('Select both a resume and a job', 'error');
    setRunning(true);
    try {
      const { data } = await api.post(`/jobs/${jobId}/skill-gap`, { resumeId });
      setResult(data.analysis);
      toast('Skill gap analysis complete');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <Loading label="Loading skill data..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">Skill Gap Analyzer</h1><p className="text-sm text-slate-500 dark:text-slate-400">Compare a selected resume with a target job and generate a practical learning roadmap.</p></div>
        <button className="btn-secondary" onClick={load}><RefreshCcw className="h-4 w-4" /> Refresh</button>
      </div>

      <div className="card grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div><label className="label">Resume</label><select className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)}><option value="">Select resume</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}</select></div>
        <div><label className="label">Target job</label><select className="input" value={jobId} onChange={(e) => setJobId(e.target.value)}><option value="">Select job</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}{job.company ? ` • ${job.company}` : ''}</option>)}</select></div>
        <button className="btn-primary" onClick={analyze} disabled={running || !resumeId || !jobId}><GraduationCap className="h-4 w-4" /> {running ? 'Analyzing...' : 'Analyze gap'}</button>
      </div>

      {!resumes.length || !jobs.length ? (
        <EmptyState title="Setup required" description="Upload at least one resume and save at least one job description before running skill gap analysis." />
      ) : result ? <GapResult analysis={result} /> : (
        <div className="card p-10 text-center text-sm text-slate-500 dark:text-slate-400">Select a resume and target job, then run the analyzer to generate your roadmap.</div>
      )}
    </div>
  );
};

const GapResult = ({ analysis }) => {
  const payload = analysis.payload || {};
  const gaps = payload.skillGaps || [];
  const roadmap = payload.roadmap || [];
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold">Skill gap report</h2><p className="mt-1 text-sm text-slate-500">Generated {new Date(analysis.createdAt).toLocaleString()}</p></div><ScoreBadge score={analysis.compatibilityScore} /></div>
        <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{analysis.summary || payload.summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5"><h3 className="mb-3 font-semibold text-emerald-700 dark:text-emerald-300">Matched skills</h3><div className="flex flex-wrap gap-2">{(analysis.matchedSkills || []).map((skill) => <span key={skill} className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{skill}</span>)}</div></div>
        <div className="card p-5"><h3 className="mb-3 font-semibold text-red-700 dark:text-red-300">Missing skills</h3><div className="flex flex-wrap gap-2">{(analysis.missingSkills || []).map((skill) => <span key={skill} className="badge bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300">{skill}</span>)}</div></div>
      </div>

      {gaps.length > 0 && (
        <div className="card p-6">
          <h3 className="mb-4 font-semibold">Detailed skill gaps</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {gaps.map((gap, index) => (
              <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="flex items-center justify-between gap-3"><h4 className="font-semibold">{gap.skill}</h4><span className="badge bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">{gap.importance || 'required'}</span></div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{gap.reason}</p>
                {gap.projectIdeas?.length > 0 && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400"><strong>Project ideas:</strong> {gap.projectIdeas.join(', ')}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-6">
        <h3 className="mb-5 font-semibold">Learning roadmap</h3>
        <div className="space-y-4">
          {roadmap.length ? roadmap.map((phase, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 p-5 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{index + 1}</span><div><h4 className="font-semibold">{phase.title || phase.phase}</h4>{phase.duration && <p className="text-xs text-slate-500">{phase.duration}</p>}</div></div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <InfoList title="Topics" items={phase.topics} />
                <InfoList title="Practical projects" items={phase.projects} />
                <InfoList title="Resources" items={phase.resources} />
              </div>
            </div>
          )) : <p className="text-sm text-slate-500">No roadmap returned.</p>}
        </div>
      </div>
    </div>
  );
};

const InfoList = ({ title, items = [] }) => (
  <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><h5 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h5>{items.length ? <ul className="list-disc space-y-1 pl-4 text-sm text-slate-600 dark:text-slate-300">{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-slate-400">None</p>}</div>
);

export default SkillGap;
