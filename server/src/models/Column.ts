import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { applyToJSON } from './toJSON.js';

const columnSchema = new Schema(
  {
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    position: { type: Number, required: true },
  },
  { timestamps: true },
);

columnSchema.index({ board: 1, position: 1 });
applyToJSON(columnSchema);

export type ColumnAttrs = InferSchemaType<typeof columnSchema>;
export type ColumnDoc = HydratedDocument<ColumnAttrs>;
export const Column = model('Column', columnSchema);
