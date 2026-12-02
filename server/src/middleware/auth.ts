import type { RequestHandler } from 'express';
import { isValidObjectId } from 'mongoose';
import { User } from '../models/User.js';
import { asyncHandler, unauthorized } from '../utils/errors.js';
import { verifyToken } from '../utils/tokens.js';

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let userId: string;
  try {
    userId = verifyToken(token).sub;
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }
  if (!isValidObjectId(userId)) throw unauthorized();

  const user = await User.findById(userId);
  if (!user) throw unauthorized('Account no longer exists');

  req.user = { id: user.id, name: user.name, email: user.email, avatarColor: user.avatarColor ?? '#6366f1' };
  next();
});
