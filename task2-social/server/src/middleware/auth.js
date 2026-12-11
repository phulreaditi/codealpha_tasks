import jwt from 'jsonwebtoken';
import User from '../models/User.js';

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id);
  } catch {
    return null;
  }
}

// Login required
export async function protect(req, res, next) {
  const user = await userFromRequest(req);
  if (!user) return res.status(401).json({ message: 'Please log in to continue.' });
  req.user = user;
  next();
}

// Login optional: req.user is set if a valid token is sent
export async function optionalAuth(req, _res, next) {
  req.user = await userFromRequest(req);
  next();
}
