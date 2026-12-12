import { Router } from 'express';
import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task, { STATUSES } from '../models/Task.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { getProjectFor, isOwner } from '../utils/access.js';
import { shapeProject, shapeTask, TASK_POPULATE } from '../utils/shape.js';
import { notify } from '../utils/notify.js';
import { emitToProject, emitToUser, removeFromProjectRoom } from '../socket.js';

const router = Router();
router.use(protect);

const populateMembers = (q) => q.populate('members', 'name email');

// My projects, with simple progress numbers
router.get('/', async (req, res) => {
  const projects = await populateMembers(Project.find({ members: req.user._id }).sort({ updatedAt: -1 }));
  const counts = await Task.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    { $group: { _id: '$project', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  res.json(projects.map((p) => ({
    ...shapeProject(p),
    taskCount: byId[String(p._id)]?.total || 0,
    doneCount: byId[String(p._id)]?.done || 0,
  })));
});

router.post('/', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  if (!name) return res.status(400).json({ message: 'Give your project a name.' });
  if (name.length > 60) return res.status(400).json({ message: 'Project names can be up to 60 characters.' });
  if (description.length > 200) return res.status(400).json({ message: 'Descriptions can be up to 200 characters.' });
  const project = await Project.create({ name, description, owner: req.user._id, members: [req.user._id] });
  await project.populate('members', 'name email');
  res.status(201).json(shapeProject(project));
});

// One board: project + all its tasks
router.get('/:id', async (req, res) => {
  const project = await getProjectFor(req.params.id, req.user, res);
  if (!project) return;
  await project.populate('members', 'name email');
  const tasks = await Task.find({ project: project._id }).sort({ createdAt: 1 }).populate(TASK_POPULATE);
  res.json({ project: shapeProject(project), tasks: tasks.map(shapeTask) });
});

router.delete('/:id', async (req, res) => {
  const project = await getProjectFor(req.params.id, req.user, res);
  if (!project) return;
  if (!isOwner(project, req.user)) return res.status(403).json({ message: 'Only the project owner can delete it.' });
  const taskIds = (await Task.find({ project: project._id }, '_id')).map((t) => t._id);
  await Comment.deleteMany({ task: { $in: taskIds } });
  await Task.deleteMany({ project: project._id });
  const memberIds = project.members.map(String);
  await project.deleteOne();
  memberIds.forEach((id) => emitToUser(id, 'project:removed', { id: String(project._id) }));
  res.json({ message: 'Project deleted.' });
});

// Add a member by email (owner only)
router.post('/:id/members', async (req, res) => {
  const project = await getProjectFor(req.params.id, req.user, res);
  if (!project) return;
  if (!isOwner(project, req.user)) return res.status(403).json({ message: 'Only the project owner can add members.' });
  const email = String(req.body.email || '').trim().toLowerCase();
  const person = await User.findOne({ email });
  if (!person) return res.status(404).json({ message: 'No account with that email. Ask them to sign up first.' });
  if (project.members.some((m) => m.equals(person._id))) return res.status(400).json({ message: `${person.name} is already on this project.` });
  project.members.push(person._id);
  await project.save();
  await project.populate('members', 'name email');
  await notify([person._id], { text: `${req.user.name} added you to “${project.name}”.`, project: project._id }, req.user._id);
  emitToProject(project._id, 'project:updated', { id: String(project._id) });
  res.status(201).json(shapeProject(project));
});

// Remove a member (owner only)
router.delete('/:id/members/:userId', async (req, res) => {
  const project = await getProjectFor(req.params.id, req.user, res);
  if (!project) return;
  if (!isOwner(project, req.user)) return res.status(403).json({ message: 'Only the project owner can remove members.' });
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(404).json({ message: 'Member not found.' });
  if (project.owner.equals(req.params.userId)) return res.status(400).json({ message: 'The owner can’t be removed.' });
  project.members = project.members.filter((m) => !m.equals(req.params.userId));
  await project.save();
  await Task.updateMany({ project: project._id, assignee: req.params.userId }, { assignee: null });
  removeFromProjectRoom(req.params.userId, project._id);
  emitToUser(req.params.userId, 'project:removed', { id: String(project._id) });
  emitToProject(project._id, 'project:updated', { id: String(project._id) });
  await project.populate('members', 'name email');
  res.json(shapeProject(project));
});

// Create a task
router.post('/:id/tasks', async (req, res) => {
  const project = await getProjectFor(req.params.id, req.user, res);
  if (!project) return;
  const title = String(req.body.title || '').trim();
  if (!title) return res.status(400).json({ message: 'Give the task a title.' });
  if (title.length > 120) return res.status(400).json({ message: 'Titles can be up to 120 characters.' });
  const status = req.body.status || 'todo';
  if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Unknown status.' });

  let assignee = null;
  if (req.body.assignee) {
    if (!project.members.some((m) => m.equals(req.body.assignee))) return res.status(400).json({ message: 'Assignee must be a project member.' });
    assignee = req.body.assignee;
  }
  let dueDate = null;
  if (req.body.dueDate) {
    dueDate = new Date(req.body.dueDate);
    if (Number.isNaN(dueDate.getTime())) return res.status(400).json({ message: 'That due date isn’t valid.' });
  }

  const task = await Task.create({
    project: project._id, title, status, assignee, dueDate, createdBy: req.user._id,
    description: String(req.body.description || '').slice(0, 2000),
  });
  await task.populate(TASK_POPULATE);
  const shaped = shapeTask(task);
  emitToProject(project._id, 'task:created', shaped);
  if (assignee) await notify([assignee], { text: `${req.user.name} assigned you “${title}” in ${project.name}.`, project: project._id, task: task._id }, req.user._id);
  res.status(201).json(shaped);
});

export default router;
