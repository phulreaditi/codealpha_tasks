import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';

export default function Home() {
  const { token } = useAuth();
  const [tab, setTab] = useState(token ? 'feed' : 'explore');
  const [posts, setPosts] = useState([]);
  const [state, setState] = useState('loading');

  useEffect(() => { setTab(token ? 'feed' : 'explore'); }, [token]);

  useEffect(() => {
    setState('loading');
    api(tab === 'feed' ? '/posts/feed' : '/posts/explore', { token })
      .then((d) => { setPosts(d); setState('ready'); })
      .catch(() => setState('error'));
  }, [tab, token]);

  return (
    <main className="col">
      {token ? (
        <>
          <Composer onPosted={(p) => setPosts([p, ...posts])} />
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'feed'} className={tab === 'feed' ? 'tab on' : 'tab'} onClick={() => setTab('feed')}>Following</button>
            <button role="tab" aria-selected={tab === 'explore'} className={tab === 'explore' ? 'tab on' : 'tab'} onClick={() => setTab('explore')}>Everyone</button>
          </div>
        </>
      ) : (
        <section className="panel intro">
          <h1>Say something. Someone’s listening.</h1>
          <p className="muted">Post, comment, and follow people you like.</p>
          <div className="row"><Link to="/register" className="btn">Create an account</Link><Link to="/login">Log in</Link></div>
        </section>
      )}

      {state === 'loading' && <p className="muted">Loading posts…</p>}
      {state === 'error' && <p className="error">Couldn’t load posts. Check that the server is running.</p>}
      {state === 'ready' && posts.length === 0 && (
        <p className="muted">
          {tab === 'feed' ? <>Your feed is empty. <Link to="/search">Find people to follow</Link> or write your first post.</> : 'No posts yet.'}
        </p>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} onDeleted={(id) => setPosts(posts.filter((x) => x.id !== id))} />
      ))}
    </main>
  );
}
