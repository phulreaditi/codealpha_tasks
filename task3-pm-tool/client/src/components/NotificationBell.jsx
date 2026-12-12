import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function NotificationBell() {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    api('/notifications', { token }).then((d) => { setItems(d.items); setUnread(d.unread); }).catch(() => {});
  }, [token]);

  // New notifications arrive live
  useEffect(() => {
    if (!socket) return;
    const onNew = (n) => {
      setItems((cur) => (cur.some((x) => x.id === n.id) ? cur : [n, ...cur]));
      setUnread((u) => u + 1);
    };
    socket.on('notification', onNew);
    return () => socket.off('notification', onNew);
  }, [socket]);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setUnread(0);
      api('/notifications/read-all', { method: 'POST', token }).catch(() => {});
    }
  };

  return (
    <div className="bell" ref={box}>
      <button className="bell-btn" onClick={toggle} aria-label={`Notifications, ${unread} unread`} aria-expanded={open}>
        Notifications{unread > 0 && <span className="badge-count">{unread}</span>}
      </button>
      {open && (
        <div className="dropdown panel" role="menu">
          {items.length === 0 && <p className="muted pad">Nothing yet. You’ll see assignments and comments here.</p>}
          {items.map((n) => (
            <Link key={n.id} to={`/p/${n.project}`} className={n.read ? 'note' : 'note new'} onClick={() => setOpen(false)}>
              {n.text}
              <span className="muted small-text">{new Date(n.createdAt).toLocaleString()}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
