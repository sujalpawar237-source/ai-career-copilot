import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, BriefcaseBusiness, FileSearch, MessageSquareText, ShieldCheck, Sparkles, UserRoundCheck, Wand2 } from 'lucide-react';

const features = [
  { icon: FileSearch, title: 'Resume Analyzer', text: 'Upload a PDF and get an estimated ATS readiness score, keyword gaps, weak sections, and actionable fixes.' },
  { icon: BriefcaseBusiness, title: 'Job Matching', text: 'Compare your resume against real job descriptions and see matched skills, missing skills, and fit reasons.' },
  { icon: Wand2, title: 'AI Resume Writer', text: 'Generate professional summaries, experience bullets, and project descriptions without inventing facts.' },
  { icon: BarChart3, title: 'Skill Gap Roadmap', text: 'Turn missing requirements into a practical learning plan with topics, resources, and project ideas.' },
  { icon: UserRoundCheck, title: 'Interview Practice', text: 'Generate technical and HR questions, submit answers, and receive AI feedback with scores.' },
  { icon: MessageSquareText, title: 'Career Chat', text: 'Ask questions about placements, resumes, interviews, and career growth with conversation history.' }
];

const Landing = () => (
  <div className="min-h-screen bg-white dark:bg-[#0b0d12]">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
      <div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white"><Sparkles className="h-4 w-4" /></div><span className="font-bold">AI Career Copilot</span></div>
      <div className="flex items-center gap-3">
        <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">Log in</Link>
        <Link to="/register" className="btn-primary">Get started</Link>
      </div>
    </header>

    <main>
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-16 text-center sm:pt-24">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
          <Sparkles className="h-4 w-4" /> AI-powered career intelligence
        </div>
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl">Land better roles with a smarter resume and interview prep</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-300">Analyze PDFs, match job descriptions, identify skill gaps, improve your resume, and practice interviews with an AI copilot built for students and job seekers.</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register" className="btn-primary px-6 py-3 text-base">Start free <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/login" className="btn-secondary px-6 py-3 text-base">I already have an account</Link>
        </div>
        <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3">
          {['ATS-ready insights', 'Job fit scoring', 'Interview feedback'].map((item) => <div key={item} className="card p-4 text-sm font-medium text-slate-600 dark:text-slate-300">{item}</div>)}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50 py-20 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center"><h2 className="text-3xl font-bold">Everything you need to get placement-ready</h2><p className="mt-3 text-slate-600 dark:text-slate-400">A complete workflow from resume upload to interview confidence.</p></div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><Icon className="h-5 w-5" /></div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="card flex flex-col items-center justify-between gap-6 p-8 text-center sm:flex-row sm:text-left">
          <div><h2 className="text-2xl font-bold">Ready to improve your career trajectory?</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Create an account, upload your resume, and get your first AI analysis in minutes.</p></div>
          <Link to="/register" className="btn-primary shrink-0">Create account</Link>
        </div>
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400"><ShieldCheck className="h-4 w-4" /> Scores are AI estimates and should be reviewed with your own judgment.</div>
      </section>
    </main>
  </div>
);

export default Landing;
