import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Avatar from '../components/Avatar';

export default function Search() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!q.trim()) { setResults([]); setSearched(false); return; }
    const t = setTimeout(() => {
      api(`/users?search=${encodeURIComponent(q.trim())}`).then((d) => { setResults(d); setSearched(true); }).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <main className="col">
      <h1>Find people</h1>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or username" aria-label="Search people" autoFocus />
      {searched && results.length === 0 && <p className="muted">No one matches “{q}”. Try a different spelling.</p>}
      {results.map((u) => (
        <Link key={u.id} to={`/u/${u.username}`} className="panel person">
          <Avatar user={u} />
          <div><strong>{u.name}</strong> <span className="muted">@{u.username}</span><div className="muted">{u.bio}</div></div>
        </Link>
      ))}
    </main>
  );
}
