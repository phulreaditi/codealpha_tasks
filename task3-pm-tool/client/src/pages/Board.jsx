import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import TaskModal, { COLUMNS } from '../components/TaskModal';

const isOverdue = (t) => t.dueDate && t.status !== 'done' && new Date(t.dueDate) < new Date(new Date().toDateString());

function AddTask({ onAdd }) {
  const [title, setTitle] = useState('');
  const [open, setOpen] = useState(false);
  if (!open) return <button className="link add" onClick={() => setOpen(true)}>+ Add a task</button>;
  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAdd(title);
    setTitle(''); setOpen(false);
  };
  return (
    <form onSubmit={submit} className="add-form">
      <input autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" aria-label="Task title" />
      <div className="row"><button className="btn small" disabled={!title.trim()}>Add</button><button type="button" className="link" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}

export default function Board() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const { socket, connected } = useSocket();
  const nav = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [dragOver, setDragOver] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMsg, setMemberMsg] = useState('');

  const upsert = useCallback((t) => setTasks((cur) => (cur.some((x) => x.id === t.id) ? cur.map((x) => (x.id === t.id ? t : x)) : [...cur, t])), []);

  const load = useCallback(() => {
    if (!token) return;
    api(`/projects/${id}`, { token })
      .then((d) => { setProject(d.project); setTasks(d.tasks); setError(''); })
      .catch((e) => setError(e.message));
  }, [id, token]);
  useEffect(() => { load(); }, [load]);

  // Live updates from teammates
  useEffect(() => {
    if (!socket) return;
    const join = () => socket.emit('project:join', id);
    join();
    socket.on('connect', join); // re-join after a reconnect

    const onDeleted = ({ id: tid }) => { setTasks((cur) => cur.filter((x) => x.id !== tid)); setOpenId((o) => (o === tid ? null : o)); };
    const onComment = ({ taskId, commentCount }) => setTasks((cur) => cur.map((x) => (x.id === taskId ? { ...x, commentCount } : x)));
    const onRemoved = ({ id: pid }) => { if (pid === id) nav('/'); };

    socket.on('task:created', upsert);
    socket.on('task:updated', upsert);
    socket.on('task:deleted', onDeleted);
    socket.on('comment:created', onComment);
    socket.on('project:updated', load);
    socket.on('project:removed', onRemoved);
    return () => {
      socket.emit('project:leave', id);
      socket.off('connect', join);
      socket.off('task:created', upsert);
      socket.off('task:updated', upsert);
      socket.off('task:deleted', onDeleted);
      socket.off('comment:created', onComment);
      socket.off('project:updated', load);
      socket.off('project:removed', onRemoved);
    };
  }, [socket, id, load, nav, upsert]);

  if (!token) return <Navigate to="/login" replace />;
  if (error) return <main className="wide"><p className="error">{error}</p><button className="link" onClick={() => nav('/')}>Back to projects</button></main>;
  if (!project) return <main className="wide"><p className="muted">Loading board…</p></main>;

  const isOwner = project.owner === user.id;

  const addTask = async (status, title) => {
    try { upsert(await api(`/projects/${id}/tasks`, { method: 'POST', token, body: { title, status } })); }
    catch (err) { setError(err.message); }
  };

  const move = async (taskId, status) => {
    const prev = tasks;
    setTasks((cur) => cur.map((t) => (t.id === taskId ? { ...t, status } : t)));
    try { upsert(await api(`/tasks/${taskId}`, { method: 'PUT', token, body: { status } })); }
    catch (err) { setTasks(prev); setError(err.message); }
  };

  const addMember = async (e) => {
    e.preventDefault(); setMemberMsg('');
    try {
      setProject(await api(`/projects/${id}/members`, { method: 'POST', token, body: { email: memberEmail } }));
      setMemberEmail(''); setMemberMsg('Member added.');
    } catch (err) { setMemberMsg(err.message); }
  };

  const removeMember = async (m) => {
    if (!window.confirm(`Remove ${m.name} from this project?`)) return;
    try { setProject(await api(`/projects/${id}/members/${m.id}`, { method: 'DELETE', token })); load(); }
    catch (err) { setMemberMsg(err.message); }
  };

  const deleteProject = async () => {
    if (!window.confirm(`Delete “${project.name}” and all its tasks? This can’t be undone.`)) return;
    try { await api(`/projects/${id}`, { method: 'DELETE', token }); nav('/'); }
    catch (err) { setMemberMsg(err.message); }
  };

  const openTask = tasks.find((t) => t.id === openId);

  return (
    <main className="wide">
      <div className="row between wrap">
        <div>
          <h1>{project.name}</h1>
          <p className="muted">{project.description}</p>
        </div>
        <div className="row">
          <span className={connected ? 'live on' : 'live'} title={connected ? 'Updates arrive instantly' : 'Reconnecting…'}>{connected ? 'Live' : 'Offline'}</span>
          <button className="btn small ghost" onClick={() => setShowMembers(!showMembers)}>Members ({project.members.length})</button>
        </div>
      </div>

      {showMembers && (
        <section className="panel members">
          <ul>
            {project.members.map((m) => (
              <li key={m.id} className="row between">
                <span><strong>{m.name}</strong> <span className="muted">{m.email}</span>{m.id === project.owner && <span className="tag">Owner</span>}</span>
                {isOwner && m.id !== project.owner && <button className="link danger" onClick={() => removeMember(m)}>Remove</button>}
              </li>
            ))}
          </ul>
          {isOwner && (
            <form className="row" onSubmit={addMember}>
              <input type="email" placeholder="Teammate’s email (they must have an account)" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} aria-label="Teammate email" />
              <button className="btn small" disabled={!memberEmail.trim()}>Add</button>
            </form>
          )}
          {memberMsg && <p className="muted">{memberMsg}</p>}
          {isOwner && <button className="link danger" onClick={deleteProject}>Delete this project</button>}
        </section>
      )}

      <div className="columns">
        {COLUMNS.map((col) => {
          const list = tasks.filter((t) => t.status === col.key);
          return (
            <section
              key={col.key}
              className={dragOver === col.key ? 'column over' : 'column'}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.key); }}
              onDragLeave={() => setDragOver('')}
              onDrop={(e) => {
                e.preventDefault(); setDragOver('');
                const taskId = e.dataTransfer.getData('text/plain');
                const t = tasks.find((x) => x.id === taskId);
                if (t && t.status !== col.key) move(taskId, col.key);
              }}
              aria-label={col.label}
            >
              <h2>{col.label} <span className="muted">{list.length}</span></h2>
              {list.length === 0 && <p className="muted small-text">Drop a task here.</p>}
              {list.map((t) => (
                <article
                  key={t.id} className="card" draggable tabIndex={0}
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                  onClick={() => setOpenId(t.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(t.id); }}
                >
                  <div className="card-title">{t.title}</div>
                  <div className="meta">
                    {t.assignee && <span className="chip">{t.assignee.name}</span>}
                    {t.dueDate && <span className={isOverdue(t) ? 'chip late' : 'chip'}>{isOverdue(t) ? 'Overdue ' : 'Due '}{new Date(t.dueDate).toLocaleDateString()}</span>}
                    {t.commentCount > 0 && <span className="chip">{t.commentCount} comment{t.commentCount === 1 ? '' : 's'}</span>}
                  </div>
                </article>
              ))}
              <AddTask onAdd={(title) => addTask(col.key, title)} />
            </section>
          );
        })}
      </div>

      {openTask && (
        <TaskModal
          key={openTask.id + openTask.title}
          task={openTask} project={project}
          onClose={() => setOpenId(null)}
          onSaved={upsert}
          onDeleted={(tid) => { setTasks((cur) => cur.filter((x) => x.id !== tid)); setOpenId(null); }}
        />
      )}
    </main>
  );
}
