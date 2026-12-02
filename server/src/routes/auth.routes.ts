import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { asyncHandler, conflict, unauthorized } from '../utils/errors.js';
import { loginSchema, registerSchema } from '../utils/schemas.js';
import { signToken } from '../utils/tokens.js';

const router = Router();

const AVATAR_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#10b981', '#06b6d4', '#3b82f6'];

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { error: { message: 'Too many attempts. Please try again in a few minutes.' } },
});

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body as { name: string; email: string; password: string };
    if (await User.exists({ email })) throw conflict('An account with this email already exists');

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const user = await User.create({ name, email, passwordHash, avatarColor });

    res.status(201).json({ token: signToken(user.id), user: user.toJSON() });
  }),
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as { email: string; password: string };
    const user = await User.findOne({ email }).select('+passwordHash');
    // Same message for unknown email and wrong password so accounts can't be enumerated.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unauthorized('Invalid email or password');
    }
    res.json({ token: signToken(user.id), user: user.toJSON() });
  }),
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
