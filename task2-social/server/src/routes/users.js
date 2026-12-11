import { Router } from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { shapePost } from './posts.js';
import { publicUser } from './auth.js';

const router = Router();

const card = (u) => ({ id: u._id, name: u.name, username: u.username, avatar: u.avatar, bio: u.bio });

// Search people by name or username
router.get('/', async (req, res) => {
  const q = String(req.query.search || '').trim();
  if (!q) return res.json([]);
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const users = await User.find({
    $or: [{ username: { $regex: safe, $options: 'i' } }, { name: { $regex: safe, $options: 'i' } }],
  }).limit(20);
  res.json(users.map(card));
});

// Edit my own profile
router.put('/me', protect, async (req, res) => {
  const { name, bio, avatar } = req.body;
  if (name !== undefined) {
    const n = String(name).trim();
    if (!n) return res.status(400).json({ message: 'Name can’t be empty.' });
    req.user.name = n.slice(0, 50);
  }
  if (bio !== undefined) req.user.bio = String(bio).slice(0, 160);
  if (avatar !== undefined) {
    const a = String(avatar).trim();
    if (a && !/^https?:\/\//i.test(a)) return res.status(400).json({ message: 'Photo link must start with http:// or https://' });
    req.user.avatar = a;
  }
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

// Public profile + their posts
router.get('/:username', optionalAuth, async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase() });
  if (!user) return res.status(404).json({ message: 'No user with that username.' });
  const posts = await Post.find({ author: user._id }).sort({ createdAt: -1 }).limit(50).populate('author', 'name username avatar');
  const viewerId = req.user?._id;
  res.json({
    user: {
      ...card(user),
      followerCount: user.followers.length,
      followingCount: user.following.length,
      isFollowing: viewerId ? user.followers.some((id) => id.equals(viewerId)) : false,
      isMe: viewerId ? user._id.equals(viewerId) : false,
    },
    posts: posts.map((p) => shapePost(p, viewerId)),
  });
});

// Follow / unfollow (toggle)
router.post('/:username/follow', protect, async (req, res) => {
  const target = await User.findOne({ username: req.params.username.toLowerCase() });
  if (!target) return res.status(404).json({ message: 'No user with that username.' });
  if (target._id.equals(req.user._id)) return res.status(400).json({ message: 'You can’t follow yourself.' });

  const already = target.followers.some((id) => id.equals(req.user._id));
  if (already) {
    await User.updateOne({ _id: target._id }, { $pull: { followers: req.user._id } });
    await User.updateOne({ _id: req.user._id }, { $pull: { following: target._id } });
  } else {
    await User.updateOne({ _id: target._id }, { $addToSet: { followers: req.user._id } });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { following: target._id } });
  }
  const fresh = await User.findById(target._id);
  res.json({ following: !already, followerCount: fresh.followers.length });
});

export default router;
