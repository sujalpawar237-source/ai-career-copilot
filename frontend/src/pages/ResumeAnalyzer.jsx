import { useEffect, useMemo, useState } from 'react';
import { FileUp, RefreshCcw, Trash2 } from 'lucide-react';
import api from '../lib/api.js';
import { EmptyState, ErrorState, Loading, ScoreBadge } from '../components/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { cn } from '../lib/utils.js';

const ResumeAnalyzer = () => {
  const { toast } = useToast();
  const [resumes, setResumes] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [resumeRes, analysisRes] = await Promise.all([
        api.get('/resumes'),
        api.get('/analyses', { params: { type: 'resume_analysis', limit: 20 } })
      ]);
      setResumes(resumeRes.data.resumes);
      setAnalyses(analysisRes.data.analyses);
      setSelectedId((current) => current || resumeRes.data.resumes[0]?.id || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const upload = async (event) => {
    event.preventDefault();
    if (!file) return toast('Choose a PDF resume first', 'error');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      const { data } = await api.post('/resumes', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResumes((items) => [data.resume, ...items]);
      setSelectedId(data.resume.id);
      setFile(null);
      setTitle('');
      toast('Resume uploaded and text extracted');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const analyze = async (resumeId = selectedId) => {
    if (!resumeId) return toast('Select a resume first', 'error');
    setAnalyzingId(resumeId);
    try {
      const { data } = await api.post(`/resumes/${resumeId}/analyze`);
      setAnalyses((items) => [data.analysis, ...items.filter((item) => item._id !== data.analysis._id)]);
      toast('Resume analysis complete');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setAnalyzingId('');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this resume and its analyses?')) return;
    try {
      await api.delete(`/resumes/${id}`);
      setResumes((items) => items.filter((item) => item.id !== id));
      setAnalyses((items) => items.filter((item) => item.resume?._id !== id && item.resume !== id));
      toast('Resume deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const selected = resumes.find((resume) => resume.id === selectedId);
  const selectedAnalyses = useMemo(() => analyses.filter((analysis) => (analysis.resume?._id || analysis.resume) === selectedId), [analyses, selectedId]);
  const latest = selectedAnalyses[0];

  if (loading) return <Loading label="Loading resumes..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">Resume Analyzer</h1><p className="text-sm text-slate-500 dark:text-slate-400">Upload a PDF, extract text, and generate an AI-powered resume report.</p></div>
        <button className="btn-secondary" onClick={load}><RefreshCcw className="h-4 w-4" /> Refresh</button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <form onSubmit={upload} className="card space-y-4 p-5">
            <h2 className="font-semibold">Upload PDF resume</h2>
            <div><label className="label">Resume title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Final year resume" /></div>
            <div><label className="label">PDF file</label><input className="input file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700 dark:file:bg-brand-500/10 dark:file:text-brand-200" type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Maximum 5MB. Scanned/image-only PDFs are not supported.</p>
            <button className="btn-primary w-full" disabled={uploading}>{uploading ? 'Uploading...' : <><FileUp className="h-4 w-4" /> Upload resume</>}</button>
          </form>

          <div className="card p-5">
            <h2 className="mb-4 font-semibold">Your resumes</h2>
            {resumes.length ? (
              <div className="space-y-2">
                {resumes.map((resume) => (
                  <button key={resume.id} onClick={() => setSelectedId(resume.id)} className={cn('w-full rounded-xl border p-3 text-left transition', selectedId === resume.id ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10' : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><p className="truncate text-sm font-semibold">{resume.title}</p><p className="mt-1 text-xs text-slate-500">{resume.wordCount} words • {new Date(resume.createdAt).toLocaleDateString()}</p></div>
                      <span onClick={(e) => { e.stopPropagation(); remove(resume.id); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></span>
                    </div>
                  </button>
                ))}
              </div>
            ) : <EmptyState title="No resumes yet" description="Upload your first PDF resume to begin analysis." />}
          </div>
        </div>

        <div className="space-y-6">
          {selected ? (
            <div className="card p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div><h2 className="text-lg font-semibold">{selected.title}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{selected.originalName} • {selected.wordCount} words extracted</p></div>
                <button className="btn-primary" onClick={() => analyze(selected.id)} disabled={analyzingId === selected.id}>{analyzingId === selected.id ? 'Analyzing...' : 'Run AI analysis'}</button>
              </div>
              {selected.textPreview && <p className="mt-4 line-clamp-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-white/5 dark:text-slate-300">{selected.textPreview}...</p>}
            </div>
          ) : <EmptyState title="Select a resume" description="Choose or upload a resume to view its analysis report." />}

          {latest?.payload && <AnalysisReport analysis={latest} />}
          {!latest && selected && <div className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">No analysis yet for this resume. Click “Run AI analysis” to generate a report.</div>}
        </div>
      </div>
    </div>
  );
};

const AnalysisReport = ({ analysis }) => {
  const payload = analysis.payload || {};
  const sectionAnalysis = payload.sectionAnalysis || {};
  const recommendations = analysis.recommendations?.length ? analysis.recommendations : payload.recommendations || [];

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div><h2 className="text-xl font-bold">Analysis report</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Generated {new Date(analysis.createdAt).toLocaleString()}</p></div>
          <ScoreBadge score={analysis.compatibilityScore} />
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{analysis.summary || payload.overallAssessment || 'No summary available.'}</p>
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">This score is an estimate based on AI Career Copilot's own criteria. It is not a guaranteed score from any commercial ATS.</div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ListCard title="Strengths" items={analysis.strengths || payload.strengths || []} tone="good" />
        <ListCard title="Weak areas" items={analysis.weaknesses || payload.weakAreas || payload.weaknesses || []} tone="bad" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ChipCard title="Matched keywords" items={analysis.matchedSkills || payload.matchedKeywords || []} />
        <ChipCard title="Missing keywords" items={analysis.missingSkills || payload.missingKeywords || []} />
      </div>

      {Object.keys(sectionAnalysis).length > 0 && (
        <div className="card p-6">
          <h3 className="mb-4 font-semibold">Section scores</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(sectionAnalysis).map(([key, value]) => (
              <div key={key} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="mb-2 flex items-center justify-between"><span className="text-sm font-medium capitalize">{key}</span><ScoreBadge score={value?.score} /></div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{value?.feedback || 'No feedback provided.'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-6">
        <h3 className="mb-4 font-semibold">Recommendations</h3>
        <div className="space-y-3">
          {recommendations.length ? recommendations.map((item, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2"><span className="badge bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">{item.priority || 'medium'}</span><span className="text-sm font-semibold">{item.area || 'General'}</span></div>
              {item.issue && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><strong>Issue:</strong> {item.issue}</p>}
              {item.suggestion && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300"><strong>Suggestion:</strong> {item.suggestion}</p>}
              {item.example && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400"><strong>Example:</strong> {item.example}</p>}
            </div>
          )) : <p className="text-sm text-slate-500">No recommendations returned.</p>}
        </div>
      </div>
    </div>
  );
};

const ListCard = ({ title, items, tone }) => (
  <div className="card p-5">
    <h3 className="mb-3 font-semibold">{title}</h3>
    {items.length ? <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">{items.map((item, index) => <li key={index} className="flex gap-2"><span className={tone === 'good' ? 'text-emerald-500' : 'text-red-500'}>•</span>{item}</li>)}</ul> : <p className="text-sm text-slate-500">None detected.</p>}
  </div>
);

const ChipCard = ({ title, items }) => (
  <div className="card p-5">
    <h3 className="mb-3 font-semibold">{title}</h3>
    <div className="flex flex-wrap gap-2">{items.length ? items.map((item) => <span key={item} className="badge bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">{item}</span>) : <p className="text-sm text-slate-500">None detected.</p>}</div>
  </div>
);

export default ResumeAnalyzer;
