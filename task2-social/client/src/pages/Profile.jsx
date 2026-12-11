import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { username } = useParams();
  const { token, updateUser, user: me } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', avatar: '' });
  const [formError, setFormError] = useState('');

  const load = () => {
    setError('');
    api(`/users/${username}`, { token }).then((d) => { setData(d); setForm({ name: d.user.name, bio: d.user.bio || '', avatar: d.user.avatar || '' }); })
      .catch((e) => setError(e.message));
  };
  useEffect(() => { setData(null); setEditing(false); load(); }, [username, token]);

  if (error) return <main className="col"><p className="error">{error}</p></main>;
  if (!data) return <main className="col"><p className="muted">Loading profile…</p></main>;
  const u = data.user;

  const toggleFollow = async () => {
    try {
      const r = await api(`/users/${username}/follow`, { method: 'POST', token });
      setData({ ...data, user: { ...u, isFollowing: r.following, followerCount: r.followerCount } });
    } catch (e) { setError(e.message); }
  };

  const save = async (e) => {
    e.preventDefault(); setFormError('');
    try {
      const r = await api('/users/me', { method: 'PUT', token, body: form });
      updateUser({ ...me, ...r.user });
      setEditing(false); load();
    } catch (err) { setFormError(err.message); }
  };

  return (
    <main className="col">
      <section className="panel profile">
        <Avatar user={u} size={88} />
        <div className="grow">
          <div className="row between">
            <div>
              <h1>{u.name}</h1>
              <div className="muted">@{u.username}</div>
            </div>
            {u.isMe ? (
              <button className="btn small ghost" onClick={() => setEditing(!editing)}>{editing ? 'Cancel' : 'Edit profile'}</button>
            ) : token ? (
              <button className={u.isFollowing ? 'btn small ghost' : 'btn small'} onClick={toggleFollow}>
                {u.isFollowing ? 'Following' : 'Follow'}
              </button>
            ) : null}
          </div>
          {u.bio && <p>{u.bio}</p>}
          <div className="stats"><span><strong>{u.followerCount}</strong> followers</span><span><strong>{u.followingCount}</strong> following</span><span><strong>{data.posts.length}</strong> posts</span></div>
        </div>
      </section>

      {editing && (
        <form className="panel" onSubmit={save}>
          <label>Name<input value={form.name} maxLength={50} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Bio<input value={form.bio} maxLength={160} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <label>Photo link<input value={form.avatar} placeholder="https://…" onChange={(e) => setForm({ ...form, avatar: e.target.value })} /></label>
          {formError && <p className="error">{formError}</p>}
          <button className="btn small">Save profile</button>
        </form>
      )}

      {data.posts.length === 0 && <p className="muted">{u.isMe ? 'You haven’t posted yet. Share something from the home page.' : 'No posts yet.'}</p>}
      {data.posts.map((p) => (
        <PostCard key={p.id} post={p} onDeleted={(id) => setData({ ...data, posts: data.posts.filter((x) => x.id !== id) })} />
      ))}
    </main>
  );
}
