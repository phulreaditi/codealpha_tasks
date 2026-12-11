import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
export const publicUser = (u) => ({
  id: u._id, name: u.name, username: u.username, email: u.email, bio: u.bio, avatar: u.avatar,
});

router.post('/register', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name) return res.status(400).json({ message: 'Name is required.' });
  if (!/^[a-z0-9_]{3,20}$/.test(username))
    return res.status(400).json({ message: 'Username must be 3–20 characters: letters, numbers or underscore.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email.' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

  if (await User.findOne({ email })) return res.status(409).json({ message: 'That email is already registered.' });
  if (await User.findOne({ username })) return res.status(409).json({ message: 'That username is taken.' });

  const user = await User.create({ name, username, email, password });
  res.status(201).json({ token: sign(user._id), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  res.json({ token: sign(user._id), user: publicUser(user) });
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
