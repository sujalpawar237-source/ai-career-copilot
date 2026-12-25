import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const Register = () => {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) return toast('Passwords do not match', 'error');
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      toast('Account created successfully');
      navigate('/dashboard');
    } catch (error) {
      toast(error.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-[#0b0d12]">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white"><Sparkles className="h-5 w-5" /></div><h1 className="text-2xl font-bold">Create your account</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Start analyzing resumes and preparing for interviews</p></div>
        <form onSubmit={submit} className="card space-y-4 p-6">
          <div><label className="label">Full name</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Password</label><input className="input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className="label">Confirm password</label><input className="input" type="password" required minLength={8} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} /></div>
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Log in</Link></p>
      </div>
    </div>
  );
};

export default Register;
