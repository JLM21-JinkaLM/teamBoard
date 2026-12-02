import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

let mongo: MongoMemoryServer | undefined;
const app = createApp();

// Uses an in-memory MongoDB by default. Set MONGODB_TEST_URI to use your own (e.g. a local Docker Mongo).
before(async () => {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await connectDB(uri);
});

after(async () => {
  await disconnectDB();
  await mongo?.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

async function signUp(name: string, email: string) {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Password123' });
  assert.equal(res.status, 201);
  return { token: res.body.token as string, user: res.body.user as { id: string } };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('auth', () => {
  it('registers, logs in and returns the current user', async () => {
    const { user } = await signUp('Asha', 'asha@example.com');
    assert.ok(!('passwordHash' in user));

    const login = await request(app).post('/api/auth/login').send({ email: 'ASHA@example.com', password: 'Password123' });
    assert.equal(login.status, 200);

    const me = await request(app).get('/api/auth/me').set(auth(login.body.token));
    assert.equal(me.body.user.email, 'asha@example.com');
  });

  it('rejects wrong passwords and duplicate emails', async () => {
    await signUp('Asha', 'asha@example.com');
    const bad = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'nope' });
    assert.equal(bad.status, 401);
    const dup = await request(app).post('/api/auth/register').send({ name: 'Asha Two', email: 'asha@example.com', password: 'Password123' });
    assert.equal(dup.status, 409);
  });

  it('blocks protected routes without a token', async () => {
    const res = await request(app).get('/api/boards');
    assert.equal(res.status, 401);
  });
});

describe('boards, columns and tasks', () => {
  it('creates a board with default columns and moves a task between them', async () => {
    const { token } = await signUp('Asha', 'asha@example.com');

    const created = await request(app).post('/api/boards').set(auth(token)).send({ title: 'Sprint 1' });
    assert.equal(created.status, 201);
    const boardId = created.body.board.id as string;

    const detail = await request(app).get(`/api/boards/${boardId}`).set(auth(token));
    assert.deepEqual(detail.body.columns.map((c: { title: string }) => c.title), ['To Do', 'In Progress', 'In Review', 'Done']);
    const [todo, , , done] = detail.body.columns as { id: string }[];

    const task = await request(app)
      .post(`/api/boards/${boardId}/tasks`)
      .set(auth(token))
      .send({ columnId: todo.id, title: 'Build login page', priority: 'high', labels: ['frontend'] });
    assert.equal(task.status, 201);
    assert.equal(task.body.task.priority, 'high');

    const moved = await request(app)
      .patch(`/api/tasks/${task.body.task.id}`)
      .set(auth(token))
      .send({ columnId: done.id, position: 500 });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.task.column, done.id);

    const activity = await request(app).get(`/api/boards/${boardId}/activity`).set(auth(token));
    assert.ok(activity.body.activity[0].message.includes('moved "Build login page" to Done'));
  });

  it('hides boards from non-members and lets admins invite them', async () => {
    const owner = await signUp('Asha', 'asha@example.com');
    const other = await signUp('Ravi', 'ravi@example.com');

    const { body } = await request(app).post('/api/boards').set(auth(owner.token)).send({ title: 'Private' });
    const boardId = body.board.id as string;

    assert.equal((await request(app).get(`/api/boards/${boardId}`).set(auth(other.token))).status, 404);

    const invite = await request(app)
      .post(`/api/boards/${boardId}/members`)
      .set(auth(owner.token))
      .send({ email: 'ravi@example.com' });
    assert.equal(invite.status, 201);
    assert.equal(invite.body.board.members.length, 2);

    assert.equal((await request(app).get(`/api/boards/${boardId}`).set(auth(other.token))).status, 200);

    // Members cannot delete the board or invite others.
    assert.equal((await request(app).delete(`/api/boards/${boardId}`).set(auth(other.token))).status, 403);
    const memberInvite = await request(app)
      .post(`/api/boards/${boardId}/members`)
      .set(auth(other.token))
      .send({ email: 'asha@example.com' });
    assert.equal(memberInvite.status, 403);
  });

  it('validates input', async () => {
    const { token } = await signUp('Asha', 'asha@example.com');
    const res = await request(app).post('/api/boards').set(auth(token)).send({ title: '' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /title/i);
  });
});
