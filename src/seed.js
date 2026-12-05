const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('./config/env');
const connectDB = require('../config/db');
const User = require('./models/User');

async function seed() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in .env');
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin ${email} already exists`);
  } else {
    await User.create({
      name: 'Admin',
      email,
      role: 'admin',
      password: await bcrypt.hash(password, 12),
    });
    console.log(`Admin ${email} created`);
  }
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
