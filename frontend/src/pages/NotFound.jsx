import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center dark:bg-[#0b0d12]">
    <p className="text-6xl font-extrabold text-brand-600">404</p>
    <h1 className="text-2xl font-bold">Page not found</h1>
    <p className="text-sm text-slate-500 dark:text-slate-400">The page you are looking for does not exist.</p>
    <Link to="/" className="btn-primary">Back to home</Link>
  </div>
);

export default NotFound;
