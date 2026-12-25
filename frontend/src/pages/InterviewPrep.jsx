import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCcw, Trash2 } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading, ScoreBadge } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { cn } from '../lib/utils.js';

const InterviewPrep = () => {
  const { toast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ title: '', type: 'mixed', count: 8, resumeId: '', jobId: '' });
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [sessionRes, resumeRes, jobRes] = await Promise.all([api.get('/interviews'), api.get('/resumes'), api.get('/jobs')]);
      setSessions(sessionRes.data.sessions);
      setResumes(resumeRes.data.resumes);
      setJobs(jobRes.data.jobs);
      setForm((current) => ({
        ...current,
        resumeId: current.resumeId || resumeRes.data.resumes[0]?.id || '',
        jobId: current.jobId || jobRes.data.jobs[0]?.id || ''
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const generate = async (event) => {
    event.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.post('/interviews/generate', { ...form, resumeId: form.resumeId || undefined, jobId: form.jobId || undefined });
      setSessions((items) => [data.session, ...items]);
      selectSession(data.session);
      toast('Interview questions generated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const selectSession = (session) => {
    setSelected(session);
    setAnswers(Object.fromEntries((session.questions || []).map((question) => [question.id, question.answer || ''])));
  };

  const saveAnswer = async (questionId) => {
    if (!selected) return;
    setSavingQuestion(questionId);
    try {
      const { data } = await api.put(`/interviews/${selected.id}/questions/${questionId}/answer`, { answer: answers[questionId] || '' });
      setSelected(data.session);
      setSessions((items) => items.map((item) => item.id === data.session.id ? data.session : item));
      toast('Answer saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSavingQuestion('');
    }
  };

  const evaluate = async () => {
    if (!selected) return;
    setEvaluating(true);
    try {
      const { data } = await api.post(`/interviews/${selected.id}/evaluate`);
      setSelected(data.session);
      setSessions((items) => items.map((item) => item.id === data.session.id ? data.session : item));
      toast('Interview evaluation complete');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this interview session?')) return;
    try {
      await api.delete(`/interviews/${id}`);
      setSessions((items) => items.filter((item) => item.id !== id));
      if (selected?.id === id) setSelected(null);
      toast('Session deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const answeredCount = useMemo(() => (selected?.questions || []).filter((question) => (answers[question.id] || question.answer || '').trim()).length, [selected, answers]);

  if (loading) return <Loading label="Loading interview prep..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">AI Interview Preparation</h1><p className="text-sm text-slate-500 dark:text-slate-400">Generate technical and HR questions, practice answers, and get structured feedback.</p></div>
        <button className="btn-secondary" onClick={load}><RefreshCcw className="h-4 w-4" /> Refresh</button>
      </div>

      <form onSubmit={generate} className="card grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-5">
        <div className="xl:col-span-2"><label className="label">Session title</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="React interview practice" /></div>
        <div><label className="label">Resume</label><select className="input" value={form.resumeId} onChange={(e) => setForm({ ...form, resumeId: e.target.value })}><option value="">Latest resume</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}</select></div>
        <div><label className="label">Target job</label><select className="input" value={form.jobId} onChange={(e) => setForm({ ...form, jobId: e.target.value })}><option value="">No job context</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label">Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="mixed">Mixed</option><option value="technical">Technical</option><option value="hr">HR</option></select></div><div><label className="label">Questions</label><input className="input" type="number" min="3" max="15" value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} /></div></div>
        <div className="md:col-span-2 xl:col-span-5 flex justify-end"><button className="btn-primary" disabled={generating}><Plus className="h-4 w-4" /> {generating ? 'Generating...' : 'Generate questions'}</button></div>
      </form>

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Sessions</h2>
          {sessions.length ? <div className="space-y-2">{sessions.map((session) => (
            <button key={session.id} onClick={() => selectSession(session)} className={cn('w-full rounded-xl border p-3 text-left transition', selected?.id === session.id ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10' : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5')}>
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{session.title}</p><p className="mt-1 text-xs text-slate-500">{session.type} • {session.questions?.length || 0} questions • {session.status.replaceAll('_', ' ')}</p></div><ScoreBadge score={session.overallScore} /></div>
              <span onClick={(e) => { e.stopPropagation(); remove(session.id); }} className="mt-2 inline-flex rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></span>
            </button>
          ))}</div> : <EmptyState title="No sessions" description="Generate your first interview practice session above." />}
        </div>

        <div>
          {selected ? (
            <div className="space-y-5">
              <div className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div><h2 className="text-lg font-semibold">{selected.title}</h2><p className="text-sm text-slate-500">{answeredCount}/{selected.questions?.length || 0} answers saved • status: {selected.status.replaceAll('_', ' ')}</p></div>
                <button className="btn-primary" onClick={evaluate} disabled={evaluating || !answeredCount}>{evaluating ? 'Evaluating...' : 'Evaluate answers'}</button>
              </div>

              {(selected.questions || []).map((question, index) => (
                <QuestionCard key={question.id} index={index} question={question} answer={answers[question.id] || ''} onChange={(value) => setAnswers((items) => ({ ...items, [question.id]: value }))} onSave={() => saveAnswer(question.id)} saving={savingQuestion === question.id} />
              ))}
            </div>
          ) : <EmptyState title="Select a session" description="Choose an interview session or generate a new one to start practicing." />}
        </div>
      </div>
    </div>
  );
};

const QuestionCard = ({ index, question, answer, onChange, onSave, saving }) => (
  <div className="card p-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div><div className="flex flex-wrap items-center gap-2"><span className="badge bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">Q{index + 1}</span><span className="badge bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">{question.type}</span><span className="badge bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">{question.difficulty}</span><span className="text-xs text-slate-400">{question.category}</span></div><p className="mt-3 text-base font-medium leading-7">{question.question}</p></div>
      {question.evaluation && <ScoreBadge score={question.evaluation.score} />}
    </div>

    <textarea className="input mt-4 min-h-28" value={answer} onChange={(e) => onChange(e.target.value)} placeholder="Write your answer here..." />
    <div className="mt-3 flex justify-end"><button className="btn-secondary px-3 py-2 text-xs" onClick={onSave} disabled={saving}>{saving ? 'Saving...' : 'Save answer'}</button></div>

    {question.evaluation && (
      <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-white/5">
        <h4 className="mb-2 text-sm font-semibold">AI feedback</h4>
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{question.evaluation.feedback}</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <FeedbackList title="Strengths" items={question.evaluation.strengths} good />
          <FeedbackList title="Improvements" items={question.evaluation.improvements} bad />
        </div>
        {question.evaluation.sampleAnswerOutline?.length > 0 && <div className="mt-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sample answer outline</p><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">{question.evaluation.sampleAnswerOutline.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul></div>}
      </div>
    )}
  </div>
);

const FeedbackList = ({ title, items = [], good, bad }) => (
  <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>{items.length ? <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">{items.map((item, index) => <li key={index} className={good ? 'text-emerald-600 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'}>{item}</li>)}</ul> : <p className="text-sm text-slate-400">None</p>}</div>
);

export default InterviewPrep;
