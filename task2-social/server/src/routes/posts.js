import { Router } from 'express';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = Router();
const AUTHOR_FIELDS = 'name username avatar';
const LIMIT = 50;

const shapePost = (p, viewerId) => ({
  id: p._id,
  text: p.text,
  image: p.image,
  createdAt: p.createdAt,
  author: p.author && { id: p.author._id, name: p.author.name, username: p.author.username, avatar: p.author.avatar },
  likeCount: p.likes.length,
  liked: viewerId ? p.likes.some((id) => id.equals(viewerId)) : false,
  commentCount: p.commentCount,
});
export { shapePost };

const shapeComment = (c) => ({
  id: c._id,
  text: c.text,
  createdAt: c.createdAt,
  author: c.author && { id: c.author._id, name: c.author.name, username: c.author.username, avatar: c.author.avatar },
});

const validId = (id) => mongoose.isValidObjectId(id);

// Posts from people I follow, plus mine
router.get('/feed', protect, async (req, res) => {
  const authors = [req.user._id, ...req.user.following];
  const posts = await Post.find({ author: { $in: authors } })
    .sort({ createdAt: -1 }).limit(LIMIT).populate('author', AUTHOR_FIELDS);
  res.json(posts.map((p) => shapePost(p, req.user._id)));
});

// Everyone's latest posts
router.get('/explore', optionalAuth, async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(LIMIT).populate('author', AUTHOR_FIELDS);
  res.json(posts.map((p) => shapePost(p, req.user?._id)));
});

router.post('/', protect, async (req, res) => {
  const text = String(req.body.text || '').trim();
  const image = String(req.body.image || '').trim();
  if (!text) return res.status(400).json({ message: 'Write something before posting.' });
  if (text.length > 500) return res.status(400).json({ message: 'Posts can be up to 500 characters.' });
  if (image && !/^https?:\/\//i.test(image)) return res.status(400).json({ message: 'Image link must start with http:// or https://' });
  const post = await Post.create({ author: req.user._id, text, image });
  await post.populate('author', AUTHOR_FIELDS);
  res.status(201).json(shapePost(post, req.user._id));
});

router.delete('/comments/:commentId', protect, async (req, res) => {
  if (!validId(req.params.commentId)) return res.status(404).json({ message: 'Comment not found.' });
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found.' });
  if (!comment.author.equals(req.user._id)) return res.status(403).json({ message: 'You can only delete your own comments.' });
  await comment.deleteOne();
  await Post.updateOne({ _id: comment.post }, { $inc: { commentCount: -1 } });
  res.json({ message: 'Comment deleted.' });
});

router.delete('/:id', protect, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: 'Post not found.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  if (!post.author.equals(req.user._id)) return res.status(403).json({ message: 'You can only delete your own posts.' });
  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();
  res.json({ message: 'Post deleted.' });
});

// Like / unlike (toggle)
router.post('/:id/like', protect, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: 'Post not found.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  const alreadyLiked = post.likes.some((id) => id.equals(req.user._id));
  const updated = await Post.findByIdAndUpdate(
    post._id,
    alreadyLiked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } },
    { new: true }
  );
  res.json({ liked: !alreadyLiked, likeCount: updated.likes.length });
});

router.get('/:id/comments', async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: 'Post not found.' });
  const comments = await Comment.find({ post: req.params.id }).sort({ createdAt: 1 }).populate('author', AUTHOR_FIELDS);
  res.json(comments.map(shapeComment));
});

router.post('/:id/comments', protect, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: 'Post not found.' });
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Write a comment first.' });
  if (text.length > 300) return res.status(400).json({ message: 'Comments can be up to 300 characters.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  const comment = await Comment.create({ post: post._id, author: req.user._id, text });
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  await comment.populate('author', AUTHOR_FIELDS);
  res.status(201).json(shapeComment(comment));
});

export default router;
