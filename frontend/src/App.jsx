import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
import ResumeAnalyzer from './pages/ResumeAnalyzer.jsx';
import JobMatcher from './pages/JobMatcher.jsx';
import SkillGap from './pages/SkillGap.jsx';
import ResumeImprover from './pages/ResumeImprover.jsx';
import InterviewPrep from './pages/InterviewPrep.jsx';
import CareerChat from './pages/CareerChat.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
  </div>
);

const AuthRedirect = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" /></div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

const App = () => (
  <ThemeProvider>
    <ToastProvider>
      <ErrorBoundary>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<AuthRedirect><Login /></AuthRedirect>} />
            <Route path="/register" element={<AuthRedirect><Register /></AuthRedirect>} />
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Suspense fallback={<PageLoader />}><Dashboard /></Suspense>} />
              <Route path="/resumes" element={<ResumeAnalyzer />} />
              <Route path="/jobs" element={<JobMatcher />} />
              <Route path="/skill-gap" element={<SkillGap />} />
              <Route path="/improve" element={<ResumeImprover />} />
              <Route path="/interviews" element={<InterviewPrep />} />
              <Route path="/chat" element={<CareerChat />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
            <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ErrorBoundary>
    </ToastProvider>
  </ThemeProvider>
);

export default App;
