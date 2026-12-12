const person = (u) => (u && u._id ? { id: u._id, name: u.name, email: u.email } : null);

export const shapeProject = (p) => ({
  id: p._id,
  name: p.name,
  description: p.description,
  owner: String(p.owner),
  members: p.members.map((m) => (m._id ? person(m) : { id: m })),
});

export const shapeTask = (t) => ({
  id: t._id,
  project: t.project,
  title: t.title,
  description: t.description,
  status: t.status,
  dueDate: t.dueDate,
  commentCount: t.commentCount,
  createdAt: t.createdAt,
  assignee: person(t.assignee),
  createdBy: person(t.createdBy),
});

export const shapeComment = (c) => ({
  id: c._id,
  task: c.task,
  text: c.text,
  createdAt: c.createdAt,
  author: person(c.author),
});

export const shapeNotification = (n) => ({
  id: n._id, text: n.text, project: n.project, task: n.task, read: n.read, createdAt: n.createdAt,
});

export const TASK_POPULATE = [
  { path: 'assignee', select: 'name email' },
  { path: 'createdBy', select: 'name email' },
];
