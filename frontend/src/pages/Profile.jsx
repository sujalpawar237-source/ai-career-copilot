import { useEffect, useState } from 'react';
import { Save, UserRound } from 'lucide-react';
import api from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Loading } from '../components/States.jsx';

const levels = ['unspecified', 'fresher', 'junior', 'mid', 'senior'];

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', targetRole: '', experienceLevel: 'unspecified', preferredLocations: '', skills: '', bio: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      targetRole: user.targetRole || '',
      experienceLevel: user.experienceLevel || 'unspecified',
      preferredLocations: (user.preferredLocations || []).join(', '),
      skills: (user.skills || []).join(', '),
      bio: user.bio || ''
    });
    setLoading(false);
  }, [user]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.put('/users/profile', {
        name: form.name,
        targetRole: form.targetRole,
        experienceLevel: form.experienceLevel,
        preferredLocations: form.preferredLocations.split(',').map((item) => item.trim()).filter(Boolean),
        skills: form.skills.split(',').map((item) => item.trim()).filter(Boolean),
        bio: form.bio
      });
      await refreshUser();
      toast('Profile updated');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div><h1 className="text-2xl font-bold">Profile</h1><p className="text-sm text-slate-500 dark:text-slate-400">Your profile helps personalize AI recommendations and interview questions.</p></div>
      <form onSubmit={save} className="card space-y-5 p-6">
        <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-white"><UserRound className="h-5 w-5" /></div><div><p className="font-semibold">{user?.email}</p><p className="text-xs text-slate-500">Account email</p></div></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Full name</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Target role</label><input className="input" value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} placeholder="Full Stack Developer" /></div>
          <div><label className="label">Experience level</label><select className="input" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}>{levels.map((level) => <option key={level} value={level}>{level[0].toUpperCase() + level.slice(1)}</option>)}</select></div>
          <div><label className="label">Preferred locations</label><input className="input" value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} placeholder="Bengaluru, Remote" /></div>
        </div>
        <div><label className="label">Skills</label><input className="input" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, Node.js, MongoDB, JavaScript" /><p className="mt-1 text-xs text-slate-500">Separate skills with commas.</p></div>
        <div><label className="label">Bio</label><textarea className="input min-h-28" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell the AI about your background and goals..." /></div>
        <div className="flex justify-end"><button className="btn-primary" disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save profile'}</button></div>
      </form>
    </div>
  );
};

export default Profile;
