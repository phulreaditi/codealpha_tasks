import { Router } from 'express';
import mongoose from 'mongoose';
import Task, { STATUSES } from '../models/Task.js';
import Comment from '../models/Comment.js';
import { protect } from '../middleware/auth.js';
import { getProjectFor, isOwner } from '../utils/access.js';
import { shapeTask, shapeComment, TASK_POPULATE } from '../utils/shape.js';
import { notify } from '../utils/notify.js';
import { emitToProject } from '../socket.js';

const router = Router();
router.use(protect);

const STATUS_LABEL = { todo: 'To do', in_progress: 'In progress', done: 'Done' };

// Loads a task and checks the user belongs to its project
async function loadTask(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Task not found.' }); return {}; }
  const task = await Task.findById(req.params.id);
  if (!task) { res.status(404).json({ message: 'Task not found.' }); return {}; }
  const project = await getProjectFor(task.project, req.user, res);
  if (!project) return {};
  return { task, project };
}

router.put('/:id', async (req, res) => {
  const { task, project } = await loadTask(req, res);
  if (!task) return;
  const b = req.body;
  const before = { assignee: String(task.assignee || ''), status: task.status };

  if (b.title !== undefined) {
    const t = String(b.title).trim();
    if (!t) return res.status(400).json({ message: 'Title can’t be empty.' });
    if (t.length > 120) return res.status(400).json({ message: 'Titles can be up to 120 characters.' });
    task.title = t;
  }
  if (b.description !== undefined) task.description = String(b.description).slice(0, 2000);
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return res.status(400).json({ message: 'Unknown status.' });
    task.status = b.status;
  }
  if (b.assignee !== undefined) {
    if (!b.assignee) task.assignee = null;
    else if (!project.members.some((m) => m.equals(b.assignee))) return res.status(400).json({ message: 'Assignee must be a project member.' });
    else task.assignee = b.assignee;
  }
  if (b.dueDate !== undefined) {
    if (!b.dueDate) task.dueDate = null;
    else {
      const d = new Date(b.dueDate);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ message: 'That due date isn’t valid.' });
      task.dueDate = d;
    }
  }
  await task.save();
  await task.populate(TASK_POPULATE);
  const shaped = shapeTask(task);
  emitToProject(project._id, 'task:updated', shaped);

  // Notifications
  if (task.assignee && String(task.assignee._id) !== before.assignee) {
    await notify([task.assignee._id], { text: `${req.user.name} assigned you “${task.title}” in ${project.name}.`, project: project._id, task: task._id }, req.user._id);
  } else if (task.assignee && task.status !== before.status) {
    await notify([task.assignee._id], { text: `${req.user.name} moved “${task.title}” to ${STATUS_LABEL[task.status]}.`, project: project._id, task: task._id }, req.user._id);
  }
  res.json(shaped);
});

router.delete('/:id', async (req, res) => {
  const { task, project } = await loadTask(req, res);
  if (!task) return;
  if (!task.createdBy.equals(req.user._id) && !isOwner(project, req.user))
    return res.status(403).json({ message: 'Only the task’s creator or the project owner can delete it.' });
  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();
  emitToProject(project._id, 'task:deleted', { id: String(task._id), project: String(project._id) });
  res.json({ message: 'Task deleted.' });
});

router.get('/:id/comments', async (req, res) => {
  const { task } = await loadTask(req, res);
  if (!task) return;
  const comments = await Comment.find({ task: task._id }).sort({ createdAt: 1 }).populate('author', 'name email');
  res.json(comments.map(shapeComment));
});

router.post('/:id/comments', async (req, res) => {
  const { task, project } = await loadTask(req, res);
  if (!task) return;
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Write a comment first.' });
  if (text.length > 500) return res.status(400).json({ message: 'Comments can be up to 500 characters.' });

  const comment = await Comment.create({ task: task._id, author: req.user._id, text });
  const updated = await Task.findByIdAndUpdate(task._id, { $inc: { commentCount: 1 } }, { new: true });
  await comment.populate('author', 'name email');
  const shaped = shapeComment(comment);
  emitToProject(project._id, 'comment:created', { taskId: String(task._id), comment: shaped, commentCount: updated.commentCount });
  await notify([task.assignee, task.createdBy], {
    text: `${req.user.name} commented on “${task.title}”.`, project: project._id, task: task._id,
  }, req.user._id);
  res.status(201).json(shaped);
});

export default router;
