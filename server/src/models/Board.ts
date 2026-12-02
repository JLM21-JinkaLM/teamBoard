import { Schema, model, type InferSchemaType, type HydratedDocument, Types } from 'mongoose';
import { applyToJSON } from './toJSON.js';

export const ROLES = ['admin', 'member'] as const;
export type Role = (typeof ROLES)[number];

const memberSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ROLES, default: 'member' },
  },
  { _id: false },
);

const boardSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#6366f1' },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);

boardSchema.index({ 'members.user': 1, updatedAt: -1 });
applyToJSON(boardSchema);

export type BoardAttrs = InferSchemaType<typeof boardSchema>;
export type BoardDoc = HydratedDocument<BoardAttrs>;
export const Board = model('Board', boardSchema);

/** Works whether `members.user` is populated or still an ObjectId. */
export function memberUserId(member: { user: unknown }): string {
  const u = member.user as { _id?: Types.ObjectId } | Types.ObjectId;
  if (u && typeof u === 'object' && '_id' in u && u._id) return String(u._id);
  return String(u);
}
