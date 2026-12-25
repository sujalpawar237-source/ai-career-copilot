import { useEffect, useState } from 'react';
import { Check, Copy, RefreshCcw, Wand2 } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';

const sections = [
  { value: 'all', label: 'Full resume' },
  { value: 'summary', label: 'Professional summary' },
  { value: 'experience', label: 'Experience bullets' },
  { value: 'projects', label: 'Project descriptions' },
  { value: 'skills', label: 'Skills section' }
];

const ResumeImprover = () => {
  const { toast } = useToast();
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumeId, setResumeId] = useState('');
  const [jobId, setJobId] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [section, setSection] = useState('all');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [resumeRes, jobRes] = await Promise.all([api.get('/resumes'), api.get('/jobs')]);
      setResumes(resumeRes.data.resumes);
      setJobs(jobRes.data.jobs);
      setResumeId((current) => current || resumeRes.data.resumes[0]?.id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const improve = async () => {
    if (!resumeId) return toast('Select a resume first', 'error');
    setRunning(true);
    try {
      const { data } = await api.post(`/resumes/${resumeId}/improve`, { jobId: jobId || undefined, targetRole, section });
      setResult(data.result);
      toast('AI resume draft generated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  const copy = async (key, text) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  if (loading) return <Loading label="Loading resume tools..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">AI Resume Writer</h1><p className="text-sm text-slate-500 dark:text-slate-400">Rewrite your resume with stronger wording while preserving only facts from the original.</p></div>
        <button className="btn-secondary" onClick={load}><RefreshCcw className="h-4 w-4" /> Refresh</button>
      </div>

      <div className="card grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-5">
        <div className="xl:col-span-2"><label className="label">Resume</label><select className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)}><option value="">Select resume</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}</select></div>
        <div><label className="label">Target role</label><input className="input" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Frontend Developer" /></div>
        <div><label className="label">Optional job</label><select className="input" value={jobId} onChange={(e) => setJobId(e.target.value)}><option value="">No job context</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></div>
        <div><label className="label">Section</label><select className="input" value={section} onChange={(e) => setSection(e.target.value)}>{sections.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
      </div>
      <div className="flex justify-end"><button className="btn-primary" onClick={improve} disabled={running || !resumeId}><Wand2 className="h-4 w-4" /> {running ? 'Generating...' : 'Improve resume'}</button></div>

      {!resumes.length ? <EmptyState title="No resumes available" description="Upload a PDF resume before using the AI resume writer." /> : result ? <Result result={result} copied={copied} copy={copy} /> : <div className="card p-10 text-center text-sm text-slate-500 dark:text-slate-400">Configure the options above and generate an improved draft.</div>}
    </div>
  );
};

const Result = ({ result, copied, copy }) => {
  const copyBlock = (key, title, content) => (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
      <div className="mb-2 flex items-center justify-between"><h4 className="font-semibold">{title}</h4><button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => copy(key, content)}>{copied === key ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />} Copy</button></div>
      <div className="whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">{content}</div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">{result.disclaimer || 'Review all AI-generated content carefully and do not add claims that are not true.'}</div>
      {result.summary && copyBlock('summary', 'Professional summary', result.summary)}
      {result.experience?.length > 0 && (
        <div className="card p-5"><h3 className="mb-4 font-semibold">Experience</h3><div className="space-y-4">{result.experience.map((item, index) => <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-white/10"><p className="font-semibold">{item.title}{item.company ? ` • ${item.company}` : ''}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">{item.bullets?.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}</ul><button className="btn-secondary mt-3 px-3 py-1.5 text-xs" onClick={() => copy(`exp-${index}`, item.bullets?.join('\n') || '')}>{copied === `exp-${index}` ? 'Copied' : 'Copy bullets'}</button></div>)}</div></div>
      )}
      {result.projects?.length > 0 && (
        <div className="card p-5"><h3 className="mb-4 font-semibold">Projects</h3><div className="space-y-4">{result.projects.map((project, index) => <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-white/10"><p className="font-semibold">{project.name}</p>{project.description && <p className="mt-1 text-sm text-slate-500">{project.description}</p>}<ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">{project.bullets?.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}</ul><button className="btn-secondary mt-3 px-3 py-1.5 text-xs" onClick={() => copy(`proj-${index}`, `${project.name}\n${project.description || ''}\n${project.bullets?.join('\n') || ''}`)}>{copied === `proj-${index}` ? 'Copied' : 'Copy project'}</button></div>)}</div></div>
      )}
      {result.skills?.length > 0 && copyBlock('skills', 'Suggested skills section', result.skills.join(', '))}
      {result.notes?.length > 0 && <div className="card p-5"><h3 className="mb-3 font-semibold">Manual improvement notes</h3><ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">{result.notes.map((note, index) => <li key={index}><strong>{note.area}:</strong> {note.suggestion}</li>)}</ul></div>}
    </div>
  );
};

export default ResumeImprover;
