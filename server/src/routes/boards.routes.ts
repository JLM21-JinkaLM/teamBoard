import { Router } from 'express';
import { Types } from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Activity } from '../models/Activity.js';
import { Board, memberUserId, type BoardDoc, type Role } from '../models/Board.js';
import { Column } from '../models/Column.js';
import { Task } from '../models/Task.js';
import { User, USER_PUBLIC_FIELDS } from '../models/User.js';
import { emitToBoard, logActivity } from '../realtime/events.js';
import { isOwner, loadBoardForUser } from '../utils/access.js';
import { asyncHandler, badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import {
  addMemberSchema,
  createBoardSchema,
  createColumnSchema,
  createTaskSchema,
  updateBoardSchema,
  updateMemberSchema,
  type CreateTaskInput,
} from '../utils/schemas.js';

const router = Router();
router.use(requireAuth);

const DEFAULT_COLUMNS = ['To Do', 'In Progress', 'In Review', 'Done'];
const POSITION_STEP = 1000;

async function serializeBoard(board: BoardDoc) {
  await board.populate('members.user', USER_PUBLIC_FIELDS);
  return board.toJSON();
}

export async function assertAssigneesAreMembers(board: BoardDoc, assignees: string[]): Promise<void> {
  const memberIds = new Set(board.members.map(memberUserId));
  const outsider = assignees.find((id) => !memberIds.has(id));
  if (outsider) throw badRequest('Tasks can only be assigned to board members');
}

/** GET /api/boards - boards the current user belongs to, newest activity first. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const boards = await Board.find({ 'members.user': userId })
      .sort({ updatedAt: -1 })
      .populate('members.user', USER_PUBLIC_FIELDS);

    const counts = await Task.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { board: { $in: boards.map((b) => b._id) } } },
      { $group: { _id: '$board', count: { $sum: 1 } } },
    ]);
    const countByBoard = new Map(counts.map((c) => [String(c._id), c.count]));

    res.json({
      boards: boards.map((b) => ({
        ...b.toJSON(),
        taskCount: countByBoard.get(b.id) ?? 0,
        role: b.members.find((m) => memberUserId(m) === userId)?.role ?? 'member',
      })),
    });
  }),
);

/** POST /api/boards - create a board with the default workflow columns. */
router.post(
  '/',
  validate(createBoardSchema),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const board = await Board.create({
      ...req.body,
      owner: userId,
      members: [{ user: userId, role: 'admin' }],
    });
    await Column.insertMany(
      DEFAULT_COLUMNS.map((title, i) => ({ board: board._id, title, position: (i + 1) * POSITION_STEP })),
    );
    await logActivity(req, board.id, 'board.created', `created the board "${board.title}"`);
    res.status(201).json({ board: { ...(await serializeBoard(board)), taskCount: 0, role: 'admin' } });
  }),
);

/** GET /api/boards/:boardId - full board with columns and tasks. */
router.get(
  '/:boardId',
  asyncHandler(async (req, res) => {
    const { board, role } = await loadBoardForUser(req.params.boardId, req.user!.id);
    const [columns, tasks] = await Promise.all([
      Column.find({ board: board._id }).sort({ position: 1 }),
      Task.find({ board: board._id }).sort({ position: 1 }).populate('assignees', USER_PUBLIC_FIELDS),
    ]);
    res.json({ board: await serializeBoard(board), columns, tasks, role });
  }),
);

router.patch(
  '/:boardId',
  validate(updateBoardSchema),
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id, { admin: true });
    board.set(req.body);
    await board.save();
    const json = await serializeBoard(board);
    emitToBoard(req, board.id, 'board:updated', json);
    await logActivity(req, board.id, 'board.updated', 'updated the board details');
    res.json({ board: json });
  }),
);

router.delete(
  '/:boardId',
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id);
    if (!isOwner(board, req.user!.id)) throw forbidden('Only the board owner can delete it');
    await Promise.all([
      Task.deleteMany({ board: board._id }),
      Column.deleteMany({ board: board._id }),
      Activity.deleteMany({ board: board._id }),
      board.deleteOne(),
    ]);
    emitToBoard(req, board.id, 'board:deleted', { id: board.id });
    res.status(204).end();
  }),
);

/* ----------------------------- Members ----------------------------- */

router.post(
  '/:boardId/members',
  validate(addMemberSchema),
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id, { admin: true });
    const { email, role } = req.body as { email: string; role: Role };

    const user = await User.findOne({ email });
    if (!user) throw notFound('No account uses that email. Ask them to sign up first.');
    if (board.members.some((m) => memberUserId(m) === user.id)) throw conflict(`${user.name} is already on this board`);

    board.members.push({ user: user._id, role });
    await board.save();
    const json = await serializeBoard(board);
    emitToBoard(req, board.id, 'board:updated', json);
    await logActivity(req, board.id, 'member.added', `added ${user.name} as ${role}`);
    res.status(201).json({ board: json });
  }),
);

router.patch(
  '/:boardId/members/:userId',
  validate(updateMemberSchema),
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id, { admin: true });
    const target = board.members.find((m) => memberUserId(m) === req.params.userId);
    if (!target) throw notFound('Member not found');
    if (isOwner(board, req.params.userId)) throw forbidden("The owner's role can't be changed");

    target.role = (req.body as { role: Role }).role;
    await board.save();
    const json = await serializeBoard(board);
    emitToBoard(req, board.id, 'board:updated', json);
    res.json({ board: json });
  }),
);

/** Admins can remove anyone except the owner; any member can remove themselves (leave). */
router.delete(
  '/:boardId/members/:userId',
  asyncHandler(async (req, res) => {
    const actorId = req.user!.id;
    const targetId = req.params.userId;
    const { board, role } = await loadBoardForUser(req.params.boardId, actorId);

    if (targetId !== actorId && role !== 'admin') throw forbidden('Only board admins can remove members');
    if (isOwner(board, targetId)) throw forbidden('The owner cannot leave or be removed. Delete the board instead.');
    const index = board.members.findIndex((m) => memberUserId(m) === targetId);
    if (index === -1) throw notFound('Member not found');

    board.members.splice(index, 1);
    await board.save();
    await Task.updateMany({ board: board._id }, { $pull: { assignees: new Types.ObjectId(targetId) } });

    const json = await serializeBoard(board);
    emitToBoard(req, board.id, 'board:updated', json);
    emitToBoard(req, board.id, 'member:removed', { userId: targetId });
    const removed = await User.findById(targetId).select('name');
    await logActivity(
      req,
      board.id,
      'member.removed',
      targetId === actorId ? 'left the board' : `removed ${removed?.name ?? 'a member'}`,
    );
    res.json({ board: json });
  }),
);

/* ----------------------------- Activity ----------------------------- */

router.get(
  '/:boardId/activity',
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id);
    const activity = await Activity.find({ board: board._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('actor', USER_PUBLIC_FIELDS);
    res.json({ activity });
  }),
);

/* --------------------- Columns & tasks (board scoped) --------------------- */

router.post(
  '/:boardId/columns',
  validate(createColumnSchema),
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id);
    const last = await Column.findOne({ board: board._id }).sort({ position: -1 }).select('position');
    const column = await Column.create({
      board: board._id,
      title: req.body.title,
      position: (last?.position ?? 0) + POSITION_STEP,
    });
    emitToBoard(req, board.id, 'column:created', column.toJSON());
    await logActivity(req, board.id, 'column.created', `added the column "${column.title}"`);
    res.status(201).json({ column });
  }),
);

router.post(
  '/:boardId/tasks',
  validate(createTaskSchema),
  asyncHandler(async (req, res) => {
    const { board } = await loadBoardForUser(req.params.boardId, req.user!.id);
    const input = req.body as CreateTaskInput;

    const column = await Column.findOne({ _id: input.columnId, board: board._id });
    if (!column) throw badRequest('Column does not belong to this board');
    await assertAssigneesAreMembers(board, input.assignees);

    const last = await Task.findOne({ column: column._id }).sort({ position: -1 }).select('position');
    const task = await Task.create({
      board: board._id,
      column: column._id,
      title: input.title,
      description: input.description,
      priority: input.priority,
      labels: input.labels,
      assignees: input.assignees,
      dueDate: input.dueDate,
      position: (last?.position ?? 0) + POSITION_STEP,
      createdBy: req.user!.id,
    });
    await task.populate('assignees', USER_PUBLIC_FIELDS);

    emitToBoard(req, board.id, 'task:created', task.toJSON());
    await logActivity(req, board.id, 'task.created', `created "${task.title}" in ${column.title}`);
    res.status(201).json({ task });
  }),
);

export default router;
