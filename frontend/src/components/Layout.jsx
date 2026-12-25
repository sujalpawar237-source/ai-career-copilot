import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BriefcaseBusiness,
  FileSearch,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  Sparkles,
  Sun,
  UserRound,
  X,
  FileText,
  GraduationCap,
  Wand2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { cn } from '../lib/utils.js';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/resumes', label: 'Resume Analyzer', icon: FileSearch },
  { to: '/jobs', label: 'Job Matcher', icon: BriefcaseBusiness },
  { to: '/skill-gap', label: 'Skill Gap', icon: GraduationCap },
  { to: '/improve', label: 'AI Resume Writer', icon: Wand2 },
  { to: '/interviews', label: 'Interview Prep', icon: FileText },
  { to: '/chat', label: 'Career Chat', icon: MessageSquareText },
  { to: '/profile', label: 'Profile', icon: UserRound }
];

const Layout = () => {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) => cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
            isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
          )}
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white/90 backdrop-blur dark:border-white/10 dark:bg-[#0d1017]/90 lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5 dark:border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white"><Sparkles className="h-4 w-4" /></div>
          <div>
            <p className="text-sm font-bold">AI Career Copilot</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Career intelligence</p>
          </div>
        </div>
        {nav}
        <div className="border-t border-slate-200 p-4 dark:border-white/10">
          <div className="mb-3 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
          <button onClick={handleLogout} className="btn-secondary w-full">Logout</button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white dark:bg-[#0d1017]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-white/10">
              <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-600" /><span className="font-bold">AI Career Copilot</span></div>
              <button onClick={() => setMobileOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            {nav}
            <div className="border-t border-slate-200 p-4 dark:border-white/10"><button onClick={handleLogout} className="btn-secondary w-full">Logout</button></div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-white/10 dark:bg-[#0d1017]/80 sm:px-6">
          <button className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10 lg:hidden" onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" /></button>
          <div className="hidden lg:block">
            <p className="text-sm font-semibold">Welcome back, {user?.name?.split(' ')[0]}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Your AI-powered career workspace</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="rounded-xl border border-slate-200 p-2.5 dark:border-white/10" aria-label="Toggle theme">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{user?.name?.[0]?.toUpperCase()}</div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
