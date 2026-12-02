import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: { message: `Route ${req.method} ${req.originalUrl} not found` } });
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors;
    const first = err.issues[0];
    const message = first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Invalid input';
    return res.status(400).json({ error: { message, details: fieldErrors } });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: { message: `Invalid ${err.path}` } });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: { message: err.message } });
  }

  if (typeof err === 'object' && err && 'code' in err && err.code === 11000) {
    return res.status(409).json({ error: { message: 'That record already exists' } });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Malformed JSON body' } });
  }

  console.error(err);
  return res.status(500).json({
    error: { message: env.isProd ? 'Something went wrong' : String(err?.message ?? err) },
  });
};
