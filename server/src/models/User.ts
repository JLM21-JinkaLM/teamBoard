import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { applyToJSON } from './toJSON.js';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    avatarColor: { type: String, default: '#6366f1' },
  },
  { timestamps: true },
);

applyToJSON(userSchema, ['passwordHash']);

export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserAttrs>;
export const User = model('User', userSchema);

/** Public fields used when populating users inside other documents. */
export const USER_PUBLIC_FIELDS = 'name email avatarColor';
