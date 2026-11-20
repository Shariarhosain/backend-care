// Seeds the database with an admin, a few demo users, notes and posts.
// Usage: npm run seed   (WARNING: clears the users, notes and posts collections)
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Note from './models/Note.js';
import Post from './models/Post.js';

const demoUsers = [
  { name: 'Rahim Uddin', email: 'rahim@notes.com', interests: ['chess', 'reading', 'coding'] },
  { name: 'Karim Ahmed', email: 'karim@notes.com', interests: ['football', 'chess'] },
  { name: 'Nusrat Jahan', email: 'nusrat@notes.com', interests: ['reading', 'travel', 'photography'] },
  { name: 'Tania Akter', email: 'tania@notes.com', interests: ['coding', 'travel'] },
];

const run = async () => {
  await connectDB();

  // Make the DB indexes match the schemas exactly (creates missing ones,
  // drops any that are not declared with schema.index()).
  await Promise.all([User.syncIndexes(), Note.syncIndexes(), Post.syncIndexes()]);

  await Promise.all([User.deleteMany({}), Note.deleteMany({}), Post.deleteMany({})]);

  const admin = await User.create({
    name: process.env.ADMIN_NAME || 'Admin',
    email: process.env.ADMIN_EMAIL || 'admin@notes.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'admin',
    interests: ['management', 'reading'],
  });

  // User.create() one by one so the pre('save') hook hashes each password.
  const users = [];
  for (const data of demoUsers) {
    users.push(await User.create({ ...data, password: 'User@123', role: 'user' }));
  }

  const everyone = [admin, ...users];

  const notes = [];
  const posts = [];
  for (const user of everyone) {
    const firstName = user.name.split(' ')[0];
    for (let i = 1; i <= 3; i++) {
      notes.push({
        user: user._id,
        title: `${firstName}'s private note #${i}`,
        content: `This note belongs to ${user.name}. Only they (and admins) can see it.`,
      });
    }
    for (let i = 1; i <= 2; i++) {
      posts.push({
        author: user._id,
        title: `${firstName}'s public post #${i}`,
        content: `Hello everyone! This is post #${i} by ${user.name}.`,
      });
    }
  }

  await Note.insertMany(notes);
  await Post.insertMany(posts);

  console.log('\nSeed complete:');
  console.log(`  ${everyone.length} users, ${notes.length} notes, ${posts.length} posts`);
  console.log(`  Admin login: ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);
  console.log('  User logins: rahim@notes.com, karim@notes.com, nusrat@notes.com, tania@notes.com / User@123\n');
};

run()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
