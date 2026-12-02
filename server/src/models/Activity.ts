import { Schema, model, type InferSchemaType } from 'mongoose';
import { applyToJSON } from './toJSON.js';

const activitySchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    message: { type: String, required: true, maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ board: 1, createdAt: -1 });
applyToJSON(activitySchema);

export type ActivityAttrs = InferSchemaType<typeof activitySchema>;
export const Activity = model('Activity', activitySchema);
