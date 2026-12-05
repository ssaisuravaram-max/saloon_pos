const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, try again later' },
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Valid email is required')),
  password: z.string().min(1, 'Password is required').max(128),
});

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email('Valid email is required')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['admin', 'staff']).default('staff'),
});

// Compared when the user is unknown so response time does not reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });

router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+password');
  const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !ok || !user.isActive) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json({ success: true, token: signToken(user), user });
});

router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.post(
  '/register',
  protect,
  restrictTo('admin'),
  validate({ body: registerSchema }),
  async (req, res) => {
    const { name, email, password, role } = req.valid.body;
    const user = await User.create({ name, email, role, password: await bcrypt.hash(password, 12) });
    res.status(201).json({ success: true, user });
  }
);

module.exports = router;
