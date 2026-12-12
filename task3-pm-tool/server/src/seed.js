// Demo data. Every demo account has the password  demo1234
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Project from './models/Project.js';
import Task from './models/Task.js';
import Comment from './models/Comment.js';
import Notification from './models/Notification.js';

await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User, Project, Task, Comment, Notification].map((m) => m.deleteMany({})));

const ava = await User.create({ name: 'Ava Singh', email: 'ava@demo.com', password: 'demo1234' });
const ben = await User.create({ name: 'Ben Carter', email: 'ben@demo.com', password: 'demo1234' });
const chen = await User.create({ name: 'Chen Wei', email: 'chen@demo.com', password: 'demo1234' });

const site = await Project.create({
  name: 'Website redesign', description: 'New homepage and pricing page for launch.',
  owner: ava._id, members: [ava._id, ben._id, chen._id],
});
await Project.create({ name: 'Study group', description: 'Weekly revision plan.', owner: ben._id, members: [ben._id, ava._id] });

const day = 86400000;
const t = (title, status, assignee, createdBy, due, description = '') =>
  Task.create({ project: site._id, title, status, assignee: assignee?._id || null, createdBy: createdBy._id, dueDate: due ? new Date(Date.now() + due * day) : null, description });

const tasks = [
  await t('Collect brand assets', 'done', ben, ava, -2, 'Logos, fonts and colour codes in one folder.'),
  await t('Write homepage copy', 'in_progress', ava, ava, 2, 'Short headline, three benefits, one call to action.'),
  await t('Design pricing page', 'in_progress', chen, ava, 4),
  await t('Set up analytics', 'todo', ben, ava, 7),
  await t('Test on mobile', 'todo', null, ava, 9),
  await t('Plan launch announcement', 'todo', chen, ava, null),
];

const c = async (task, author, text) => {
  await Comment.create({ task: task._id, author: author._id, text });
  await Task.updateOne({ _id: task._id }, { $inc: { commentCount: 1 } });
};
await c(tasks[1], ben, 'Can we keep the headline under ten words?');
await c(tasks[1], ava, 'Yes, drafting a shorter version now.');
await c(tasks[2], ava, 'Please use the brand colours from the shared folder.');

await Notification.create({ user: ava._id, text: 'Ben Carter commented on “Write homepage copy”.', project: site._id, task: tasks[1]._id });

console.log('Seeded 3 users, 2 projects, 6 tasks. Login: ava@demo.com / demo1234  (also ben@ and chen@)');
await mongoose.disconnect();
