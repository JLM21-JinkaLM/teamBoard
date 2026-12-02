/**
 * Creates two demo accounts and a sample board.
 *   npm run seed
 * Logins: demo@teamboard.dev / Password123  and  alex@teamboard.dev / Password123
 */
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { Activity } from './models/Activity.js';
import { Board } from './models/Board.js';
import { Column } from './models/Column.js';
import { Task } from './models/Task.js';
import { User } from './models/User.js';

const DEMO_PASSWORD = 'Password123';

async function upsertUser(name: string, email: string, avatarColor: string) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  return User.findOneAndUpdate(
    { email },
    { name, email, passwordHash, avatarColor },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

async function seed() {
  await connectDB();

  const demo = await upsertUser('Demo User', 'demo@teamboard.dev', '#6366f1');
  const alex = await upsertUser('Alex Rivera', 'alex@teamboard.dev', '#10b981');

  const existing = await Board.find({ owner: demo._id, title: 'Product Launch' });
  for (const b of existing) {
    await Promise.all([
      Task.deleteMany({ board: b._id }),
      Column.deleteMany({ board: b._id }),
      Activity.deleteMany({ board: b._id }),
      b.deleteOne(),
    ]);
  }

  const board = await Board.create({
    title: 'Product Launch',
    description: 'Everything needed to ship v2.0 of the mobile app.',
    color: '#8b5cf6',
    owner: demo._id,
    members: [
      { user: demo._id, role: 'admin' },
      { user: alex._id, role: 'member' },
    ],
  });

  const [todo, doing, review, done] = await Column.insertMany(
    ['To Do', 'In Progress', 'In Review', 'Done'].map((title, i) => ({ board: board._id, title, position: (i + 1) * 1000 })),
  );

  const day = 24 * 60 * 60 * 1000;
  const tasks = [
    { column: todo, title: 'Write release notes', priority: 'medium', labels: ['docs'], assignees: [alex._id], due: 5 },
    { column: todo, title: 'Set up error monitoring alerts', priority: 'high', labels: ['devops'], assignees: [demo._id], due: 3 },
    { column: todo, title: 'Design onboarding empty states', priority: 'low', labels: ['design'], assignees: [], due: null },
    { column: doing, title: 'Implement push notifications', priority: 'urgent', labels: ['mobile', 'backend'], assignees: [demo._id, alex._id], due: 1 },
    { column: doing, title: 'Optimize image loading on feed', priority: 'high', labels: ['performance'], assignees: [alex._id], due: 2 },
    { column: review, title: 'Dark mode for settings screen', priority: 'medium', labels: ['frontend'], assignees: [demo._id], due: -1 },
    { column: done, title: 'Migrate auth to JWT', priority: 'high', labels: ['backend', 'security'], assignees: [demo._id], due: null },
    { column: done, title: 'Accessibility audit (WCAG AA)', priority: 'medium', labels: ['a11y'], assignees: [alex._id], due: null },
  ];

  await Task.insertMany(
    tasks.map((t, i) => ({
      board: board._id,
      column: t.column._id,
      title: t.title,
      description: '',
      priority: t.priority,
      labels: t.labels,
      assignees: t.assignees,
      dueDate: t.due === null ? null : new Date(Date.now() + t.due * day),
      position: (i + 1) * 1000,
      createdBy: demo._id,
    })),
  );

  await Activity.create({ board: board._id, actor: demo._id, action: 'board.created', message: 'created the board "Product Launch"' });

  console.log('Seed complete.');
  console.log(`  demo@teamboard.dev / ${DEMO_PASSWORD}`);
  console.log(`  alex@teamboard.dev / ${DEMO_PASSWORD}`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error(err);
  await disconnectDB();
  process.exit(1);
});
