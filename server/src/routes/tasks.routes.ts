import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Column } from '../models/Column.js';
import { USER_PUBLIC_FIELDS } from '../models/User.js';
import { emitToBoard, logActivity } from '../realtime/events.js';
import { loadTaskForUser } from '../utils/access.js';
import { asyncHandler, badRequest } from '../utils/errors.js';
import { updateTaskSchema, type UpdateTaskInput } from '../utils/schemas.js';
import { assertAssigneesAreMembers } from './boards.routes.js';

const router = Router();
router.use(requireAuth);

router.patch(
  '/:taskId',
  validate(updateTaskSchema),
  asyncHandler(async (req, res) => {
    const { task, board } = await loadTaskForUser(req.params.taskId, req.user!.id);
    const { columnId, ...fields } = req.body as UpdateTaskInput;

    let movedTo: string | null = null;
    if (columnId && columnId !== String(task.column)) {
      const column = await Column.findOne({ _id: columnId, board: board._id });
      if (!column) throw badRequest('Column does not belong to this board');
      task.column = column._id;
      movedTo = column.title;
    }
    if (fields.assignees) await assertAssigneesAreMembers(board, fields.assignees);

    task.set(fields);
    await task.save();
    await task.populate('assignees', USER_PUBLIC_FIELDS);

    emitToBoard(req, board.id, 'task:updated', task.toJSON());
    if (movedTo) {
      await logActivity(req, board.id, 'task.moved', `moved "${task.title}" to ${movedTo}`);
    } else if (Object.keys(fields).some((k) => k !== 'position')) {
      await logActivity(req, board.id, 'task.updated', `updated "${task.title}"`);
    }
    res.json({ task });
  }),
);

router.delete(
  '/:taskId',
  asyncHandler(async (req, res) => {
    const { task, board } = await loadTaskForUser(req.params.taskId, req.user!.id);
    await task.deleteOne();
    emitToBoard(req, board.id, 'task:deleted', { id: task.id, columnId: String(task.column) });
    await logActivity(req, board.id, 'task.deleted', `deleted "${task.title}"`);
    res.status(204).end();
  }),
);

export default router;
