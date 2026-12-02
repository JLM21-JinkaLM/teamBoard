import type { Schema } from 'mongoose';

/** Exposes `id` instead of `_id` and hides internal fields in every API response. */
export function applyToJSON(schema: Schema, hidden: string[] = []): void {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      for (const key of hidden) delete ret[key];
      return ret;
    },
  });
}
