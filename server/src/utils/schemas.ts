import { z } from 'zod';
import { PRIORITIES } from '../models/Task.js';
import { ROLES } from '../models/Board.js';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Must be a hex color like #6366f1');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const createBoardSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(80),
  description: z.string().trim().max(500).optional().default(''),
  color: hexColor.optional(),
});

export const updateBoardSchema = createBoardSchema.partial().refine((v) => Object.keys(v).length > 0, {
  message: 'Nothing to update',
});

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  role: z.enum(ROLES).default('member'),
});

export const updateMemberSchema = z.object({ role: z.enum(ROLES) });

export const createColumnSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(60),
});

export const updateColumnSchema = z
  .object({
    title: z.string().trim().min(1).max(60).optional(),
    position: z.number().finite().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

const label = z.string().trim().min(1).max(24);

export const createTaskSchema = z.object({
  columnId: objectId,
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().max(5000).optional().default(''),
  priority: z.enum(PRIORITIES).optional().default('medium'),
  labels: z.array(label).max(10).optional().default([]),
  assignees: z.array(objectId).max(20).optional().default([]),
  dueDate: z.coerce.date().nullable().optional().default(null),
});

export const updateTaskSchema = z
  .object({
    columnId: objectId.optional(),
    position: z.number().finite().optional(),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(5000).optional(),
    priority: z.enum(PRIORITIES).optional(),
    labels: z.array(label).max(10).optional(),
    assignees: z.array(objectId).max(20).optional(),
    dueDate: z.coerce.date().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
