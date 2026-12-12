import { Router } from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';
import { shapeNotification } from '../utils/shape.js';

const router = Router();
router.use(protect);

router.get('/', async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30);
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ items: items.map(shapeNotification), unread });
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
});

export default router;
