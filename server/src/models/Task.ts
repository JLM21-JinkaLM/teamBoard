import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { applyToJSON } from './toJSON.js';

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

const taskSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    column: { type: Schema.Types.ObjectId, ref: 'Column', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    labels: { type: [String], default: [] },
    assignees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    dueDate: { type: Date, default: null },
    position: { type: Number, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

taskSchema.index({ column: 1, position: 1 });
applyToJSON(taskSchema);

export type TaskAttrs = InferSchemaType<typeof taskSchema>;
export type TaskDoc = HydratedDocument<TaskAttrs>;
export const Task = model('Task', taskSchema);
