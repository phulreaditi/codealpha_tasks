import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

const ago = (iso) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso)) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(iso).toLocaleDateString();
};

export default function PostCard({ post, onDeleted }) {
  const { token, user } = useAuth();
  const nav = useNavigate();
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const mine = user && post.author && user.id === post.author.id;

  const toggleLike = async () => {
    if (!token) return nav('/login');
    try {
      const r = await api(`/posts/${post.id}/like`, { method: 'POST', token });
      setLiked(r.liked); setLikeCount(r.likeCount);
    } catch (e) { setError(e.message); }
  };

  const toggleComments = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try { setComments(await api(`/posts/${post.id}/comments`)); } catch (e) { setError(e.message); }
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!token) return nav('/login');
    setError('');
    try {
      const c = await api(`/posts/${post.id}/comments`, { method: 'POST', token, body: { text } });
      setComments([...comments, c]); setCommentCount(commentCount + 1); setText('');
    } catch (err) { setError(err.message); }
  };

  const deleteComment = async (id) => {
    try {
      await api(`/posts/comments/${id}`, { method: 'DELETE', token });
      setComments(comments.filter((c) => c.id !== id)); setCommentCount(commentCount - 1);
    } catch (err) { setError(err.message); }
  };

  const deletePost = async () => {
    if (!window.confirm('Delete this post? This can’t be undone.')) return;
    try {
      await api(`/posts/${post.id}`, { method: 'DELETE', token });
      onDeleted?.(post.id);
    } catch (err) { setError(err.message); }
  };

  return (
    <article className="post panel">
      <Avatar user={post.author} />
      <div className="grow">
        <div className="row between">
          <div>
            <Link to={`/u/${post.author?.username}`} className="who"><strong>{post.author?.name}</strong></Link>{' '}
            <span className="muted">@{post.author?.username} · {ago(post.createdAt)}</span>
          </div>
          {mine && <button className="link danger" onClick={deletePost}>Delete</button>}
        </div>
        <p className="text">{post.text}</p>
        {post.image && <img className="post-img" src={post.image} alt="" loading="lazy" />}
        <div className="actions">
          <button className={liked ? 'act on' : 'act'} onClick={toggleLike} aria-pressed={liked}>
            {liked ? '♥' : '♡'} {likeCount}
          </button>
          <button className="act" onClick={toggleComments}>Comments {commentCount}</button>
        </div>
        {error && <p className="error">{error}</p>}
        {open && (
          <div className="comments">
            {comments.length === 0 && <p className="muted">No comments yet. Start the conversation.</p>}
            {comments.map((c) => (
              <div className="comment" key={c.id}>
                <Avatar user={c.author} size={28} />
                <div className="grow">
                  <Link to={`/u/${c.author?.username}`} className="who"><strong>{c.author?.name}</strong></Link>{' '}
                  <span className="muted">{ago(c.createdAt)}</span>
                  <div>{c.text}</div>
                </div>
                {user && c.author?.id === user.id && <button className="link danger" onClick={() => deleteComment(c.id)}>Delete</button>}
              </div>
            ))}
            <form className="row" onSubmit={addComment}>
              <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" aria-label="Add a comment" />
              <button className="btn small" disabled={!text.trim()}>Reply</button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
