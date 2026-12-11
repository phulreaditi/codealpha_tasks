// Fills the database with demo people, posts, follows and comments.
// Demo login for every account: password  demo1234
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Post from './models/Post.js';
import Comment from './models/Comment.js';

const av = (n) => `https://i.pravatar.cc/200?img=${n}`;
const people = [
  { name: 'Maya Rao', username: 'maya', email: 'maya@demo.com', bio: 'Photographer. Chasing good light.', avatar: av(47) },
  { name: 'Rohan Das', username: 'rohan', email: 'rohan@demo.com', bio: 'Building things with JavaScript.', avatar: av(12) },
  { name: 'Sana Iqbal', username: 'sana', email: 'sana@demo.com', bio: 'Reader, runner, tea person.', avatar: av(32) },
  { name: 'Dev Mehta', username: 'dev', email: 'dev@demo.com', bio: 'Coffee first, code second.', avatar: av(15) },
];

await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User.deleteMany({}), Post.deleteMany({}), Comment.deleteMany({})]);

const users = {};
for (const p of people) users[p.username] = await User.create({ ...p, password: 'demo1234' });

const follow = async (a, b) => {
  await User.updateOne({ _id: users[a]._id }, { $addToSet: { following: users[b]._id } });
  await User.updateOne({ _id: users[b]._id }, { $addToSet: { followers: users[a]._id } });
};
for (const [a, b] of [['maya', 'rohan'], ['maya', 'sana'], ['rohan', 'maya'], ['rohan', 'dev'], ['sana', 'maya'], ['dev', 'rohan']]) await follow(a, b);

const posts = [
  ['maya', 'Golden hour on the river today. Worth the 5am alarm.', 'https://picsum.photos/seed/river/800/500'],
  ['rohan', 'Finally got my first full-stack app talking to a real database. Small win, big grin.', ''],
  ['sana', 'Finished a book in one sitting. Recommendations for what to read next?', ''],
  ['dev', 'Hot take: the best debugging tool is a short walk.', ''],
  ['maya', 'New lens, new rules. Shooting only in black and white this week.', 'https://picsum.photos/seed/bw/800/500'],
  ['rohan', 'Reminder to commit early and commit often.', ''],
];
const created = [];
for (const [u, text, image] of posts) created.push(await Post.create({ author: users[u]._id, text, image }));

const likes = [[0, ['rohan', 'sana', 'dev']], [1, ['maya', 'dev']], [2, ['maya']], [3, ['rohan', 'sana']], [4, ['sana']], [5, ['maya', 'dev']]];
for (const [i, who] of likes) await Post.updateOne({ _id: created[i]._id }, { $set: { likes: who.map((w) => users[w]._id) } });

const comments = [[0, 'sana', 'Stunning colours!'], [0, 'rohan', 'Okay, I’m getting up early tomorrow.'], [1, 'maya', 'Congrats! What stack?'], [2, 'dev', 'Try something short and funny next.']];
for (const [i, u, text] of comments) {
  await Comment.create({ post: created[i]._id, author: users[u]._id, text });
  await Post.updateOne({ _id: created[i]._id }, { $inc: { commentCount: 1 } });
}

console.log('Seeded 4 users, 6 posts, 4 comments. Login: maya@demo.com / demo1234');
await mongoose.disconnect();
