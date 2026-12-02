import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Column } from '../models/Column.js';
import { Task } from '../models/Task.js';
import { emitToBoard, logActivity } from '../realtime/events.js';
import { loadColumnForUser } from '../utils/access.js';
import { asyncHandler, badRequest } from '../utils/errors.js';
import { updateColumnSchema } from '../utils/schemas.js';

const router = Router();
router.use(requireAuth);

router.patch(
  '/:columnId',
  validate(updateColumnSchema),
  asyncHandler(async (req, res) => {
    const { column, board } = await loadColumnForUser(req.params.columnId, req.user!.id);
    const previousTitle = column.title;
    column.set(req.body);
    await column.save();

    emitToBoard(req, board.id, 'column:updated', column.toJSON());
    if (req.body.title && req.body.title !== previousTitle) {
      await logActivity(req, board.id, 'column.renamed', `renamed "${previousTitle}" to "${column.title}"`);
    }
    res.json({ column });
  }),
);

router.delete(
  '/:columnId',
  asyncHandler(async (req, res) => {
    const { column, board } = await loadColumnForUser(req.params.columnId, req.user!.id, { admin: true });
    const remaining = await Column.countDocuments({ board: board._id });
    if (remaining <= 1) throw badRequest('A board needs at least one column');

    const { deletedCount } = await Task.deleteMany({ column: column._id });
    await column.deleteOne();

    emitToBoard(req, board.id, 'column:deleted', { id: column.id });
    await logActivity(
      req,
      board.id,
      'column.deleted',
      `deleted the column "${column.title}"${deletedCount ? ` and ${deletedCount} task(s)` : ''}`,
    );
    res.status(204).end();
  }),
);

export default router;
