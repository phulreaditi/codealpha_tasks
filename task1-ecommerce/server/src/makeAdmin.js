// Usage (from the server folder):  npm run make-admin -- you@example.com
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

const email = (process.argv[2] || '').toLowerCase();
if (!email) {
  console.log('Please give an email:  npm run make-admin -- you@example.com');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
console.log(user ? `${user.email} is now an admin. Log out and log in again on the website.` : `No account found for ${email}. Sign up on the website first.`);
await mongoose.disconnect();
