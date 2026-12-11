import { Router } from 'express';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Prices and stock are read from the DB, never trusted from the client.
router.post('/', protect, async (req, res) => {
  const { items, shippingAddress } = req.body;
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'Your cart is empty.' });
  const { fullName, address, city, postalCode } = shippingAddress || {};
  if (!fullName || !address || !city || !postalCode)
    return res.status(400).json({ message: 'Complete the shipping address.' });

  const lines = [];
  let total = 0;
  for (const { productId, qty } of items) {
    const q = Number(qty);
    const product = await Product.findById(productId);
    if (!product || !Number.isInteger(q) || q < 1) return res.status(400).json({ message: 'Invalid item in cart.' });
    if (product.stock < q) return res.status(400).json({ message: `Only ${product.stock} left of ${product.name}.` });
    lines.push({ product: product._id, name: product.name, price: product.price, qty: q });
    total += product.price * q;
  }

  for (const l of lines) await Product.updateOne({ _id: l.product }, { $inc: { stock: -l.qty } });
  const order = await Order.create({ user: req.user._id, items: lines, shippingAddress, total });
  res.status(201).json(order);
});

router.get('/mine', protect, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

export default router;
