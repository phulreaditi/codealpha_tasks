import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function Composer({ onPosted }) {
  const { token, user } = useAuth();
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [showImage, setShowImage] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const post = await api('/posts', { method: 'POST', token, body: { text, image } });
      onPosted(post);
      setText(''); setImage(''); setShowImage(false);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="composer panel" onSubmit={submit}>
      <Avatar user={user} />
      <div className="grow">
        <textarea
          value={text} maxLength={500} rows={3}
          placeholder="What’s happening?"
          onChange={(e) => setText(e.target.value)}
          aria-label="Write a post"
        />
        {showImage && (
          <input placeholder="Image link (https://…)" value={image} onChange={(e) => setImage(e.target.value)} />
        )}
        {error && <p className="error">{error}</p>}
        <div className="row between">
          <button type="button" className="link" onClick={() => setShowImage(!showImage)}>
            {showImage ? 'Remove image' : 'Add image'}
          </button>
          <span className="muted">{text.length}/500</span>
          <button className="btn small" disabled={busy || !text.trim()}>{busy ? 'Posting…' : 'Post'}</button>
        </div>
      </div>
    </form>
  );
}
