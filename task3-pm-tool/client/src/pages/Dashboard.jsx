import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Dashboard() {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [projects, setProjects] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');

  const load = () => api('/projects', { token }).then(setProjects).catch((e) => setError(e.message));
  useEffect(() => { if (token) load(); }, [token]);

  // Refresh the list when you are added to or removed from a project
  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    socket.on('project:removed', refresh);
    socket.on('notification', refresh);
    return () => { socket.off('project:removed', refresh); socket.off('notification', refresh); };
  }, [socket]);

  if (!token) return <Navigate to="/login" replace />;

  const create = async (e) => {
    e.preventDefault(); setError('');
    try {
      const p = await api('/projects', { method: 'POST', token, body: form });
      setProjects([{ ...p, taskCount: 0, doneCount: 0 }, ...(projects || [])]);
      setForm({ name: '', description: '' });
    } catch (err) { setError(err.message); }
  };

  return (
    <main className="wide">
      <h1>Hi {user.name.split(' ')[0]}, here are your projects</h1>
      <form className="panel create" onSubmit={create}>
        <input placeholder="New project name" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Project name" />
        <input placeholder="What is it about? (optional)" value={form.description} maxLength={200} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-label="Project description" />
        <button className="btn small" disabled={!form.name.trim()}>Create project</button>
      </form>
      {error && <p className="error">{error}</p>}
      {!projects && !error && <p className="muted">Loading projects…</p>}
      {projects && projects.length === 0 && <p className="muted">No projects yet. Create one above to start your first board.</p>}
      <div className="project-grid">
        {projects?.map((p) => (
          <Link key={p.id} to={`/p/${p.id}`} className="panel project-card">
            <h2>{p.name}</h2>
            <p className="muted">{p.description || 'No description'}</p>
            <div className="bar" aria-hidden="true"><span style={{ width: p.taskCount ? `${(p.doneCount / p.taskCount) * 100}%` : 0 }} /></div>
            <div className="muted small-text">{p.doneCount} of {p.taskCount} tasks done · {p.members.length} member{p.members.length === 1 ? '' : 's'}</div>
          </Link>
        ))}
      </div>
    </main>
  );
}
