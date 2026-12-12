import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export const COLUMNS = [
  { key: 'todo', label: 'To do' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export default function TaskModal({ task, project, onClose, onSaved, onDeleted }) {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [form, setForm] = useState({
    title: task.title, description: task.description || '', status: task.status,
    assignee: task.assignee?.id || '', dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
  });
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const canDelete = task.createdBy?.id === user.id || project.owner === user.id;

  useEffect(() => {
    api(`/tasks/${task.id}/comments`, { token }).then(setComments).catch((e) => setError(e.message));
  }, [task.id, token]);

  // Comments from teammates appear live
  useEffect(() => {
    if (!socket) return;
    const onComment = ({ taskId, comment }) => {
      if (taskId !== task.id) return;
      setComments((cur) => (cur.some((c) => c.id === comment.id) ? cur : [...cur, comment]));
    };
    socket.on('comment:created', onComment);
    return () => socket.off('comment:created', onComment);
  }, [socket, task.id]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setMsg(''); };

  const save = async (e) => {
    e.preventDefault(); setError(''); setMsg('');
    try {
      const updated = await api(`/tasks/${task.id}`, { method: 'PUT', token, body: form });
      onSaved(updated);
      setMsg('Saved.');
    } catch (err) { setError(err.message); }
  };

  const addComment = async (e) => {
    e.preventDefault(); setError('');
    try {
      const c = await api(`/tasks/${task.id}/comments`, { method: 'POST', token, body: { text } });
      setComments((cur) => (cur.some((x) => x.id === c.id) ? cur : [...cur, c]));
      setText('');
    } catch (err) { setError(err.message); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${task.title}”? This can’t be undone.`)) return;
    try { await api(`/tasks/${task.id}`, { method: 'DELETE', token }); onDeleted(task.id); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal panel" role="dialog" aria-modal="true" aria-label="Task details">
        <div className="row between">
          <h2>Task details</h2>
          <button className="link" onClick={onClose}>Close</button>
        </div>
        <form onSubmit={save}>
          <label>Title<input value={form.title} maxLength={120} onChange={set('title')} required /></label>
          <label>Description<textarea rows={4} value={form.description} maxLength={2000} onChange={set('description')} /></label>
          <div className="three">
            <label>Status
              <select value={form.status} onChange={set('status')}>
                {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </label>
            <label>Assigned to
              <select value={form.assignee} onChange={set('assignee')}>
                <option value="">Unassigned</option>
                {project.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
            <label>Due date<input type="date" value={form.dueDate} onChange={set('dueDate')} /></label>
          </div>
          <div className="row">
            <button className="btn small">Save changes</button>
            {msg && <span className="ok">{msg}</span>}
            {canDelete && <button type="button" className="link danger push" onClick={remove}>Delete task</button>}
          </div>
        </form>
        {error && <p className="error">{error}</p>}

        <h3>Comments ({comments.length})</h3>
        <div className="comment-list">
          {comments.length === 0 && <p className="muted">No comments yet. Ask a question or share an update.</p>}
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <strong>{c.author?.name}</strong> <span className="muted small-text">{new Date(c.createdAt).toLocaleString()}</span>
              <div>{c.text}</div>
            </div>
          ))}
        </div>
        <form className="row" onSubmit={addComment}>
          <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" aria-label="Write a comment" />
          <button className="btn small" disabled={!text.trim()}>Send</button>
        </form>
      </div>
    </div>
  );
}
