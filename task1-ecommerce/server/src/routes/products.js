import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();

// Only these fields can be set from a request
function cleanBody(b) {
  const out = {};
  if (b.name !== undefined) out.name = String(b.name).trim();
  if (b.description !== undefined) out.description = String(b.description);
  if (b.category !== undefined) out.category = String(b.category).trim();
  if (b.image !== undefined) out.image = String(b.image).trim();
  if (b.price !== undefined) out.price = Number(b.price);
  if (b.stock !== undefined) out.stock = Number(b.stock);
  return out;
}
function validate(d, requireAll) {
  if (requireAll && (!d.name || !d.category || d.price === undefined)) return 'Name, category and price are required.';
  if (d.price !== undefined && (!Number.isFinite(d.price) || d.price < 0)) return 'Price must be 0 or more.';
  if (d.stock !== undefined && (!Number.isInteger(d.stock) || d.stock < 0)) return 'Stock must be a whole number, 0 or more.';
  return null;
}

router.get('/', async (req, res) => {
  const { search, category } = req.query;
  const filter = {};
  if (category) filter.category = String(category);
  if (search) filter.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  res.json(await Product.find(filter).sort({ createdAt: -1 }));
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json(product);
});

router.post('/', protect, adminOnly, async (req, res) => {
  const data = cleanBody(req.body);
  const err = validate(data, true);
  if (err) return res.status(400).json({ message: err });
  res.status(201).json(await Product.create(data));
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
  const data = cleanBody(req.body);
  const err = validate(data, false);
  if (err) return res.status(400).json({ message: err });
  const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json(product);
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ message: 'Product deleted.' });
});

export default router;
