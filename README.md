# TeamBoard: Real-Time Team Task Board

A full-stack Kanban board where a team plans and tracks work together. When one person moves, edits or adds a task, everyone else on the board sees it **instantly**, without refreshing.

**Stack:** React 18 · TypeScript · Redux Toolkit + RTK Query · Tailwind CSS · dnd-kit · Node.js · Express · MongoDB + Mongoose · Socket.io · JWT · Zod · Jest-style tests (Vitest + React Testing Library, Node test runner + Supertest) · GitHub Actions CI · Docker

---

## Features

**Collaboration**
- Real-time sync over WebSockets (Socket.io rooms per board)
- Live presence: see who is viewing the board right now
- Activity feed: who did what, and when
- Invite teammates by email, with **Admin** and **Member** roles; any member can leave

**Boards & tasks**
- Drag and drop tasks within and between columns (mouse, touch and keyboard)
- Optimistic UI: changes appear immediately and roll back if the server rejects them
- Tasks have a description, priority, labels, assignees and a due date (overdue tasks are highlighted)
- Add, rename and delete columns
- Search and filter by text, priority, "My tasks" or "Unassigned"
- Deep links to tasks (`/boards/:id?task=:taskId`)

**Quality**
- Light and dark mode, responsive layout, accessible dialogs and keyboard support
- Route-level code splitting and vendor chunking
- Input validation with Zod on every endpoint; consistent JSON errors
- Security: bcrypt password hashing, JWT auth on REST and sockets, Helmet, CORS allow-list, rate-limited login
- Non-members get 404 (board IDs can't be probed)
- Tests for the API and the UI, and CI that runs lint, tests and builds on every push

---

## Project structure

```
teamboard/
├── client/                  React app (deploy to Vercel)
│   ├── src/
│   │   ├── app/             Redux store and typed hooks
│   │   ├── services/        RTK Query API slice, Socket.io client
│   │   ├── features/        auth, boards, board (columns, cards, modals, dnd)
│   │   ├── components/      UI kit (Button, Modal, Avatar...) and layout
│   │   ├── hooks/           useSocketConnection, useBoardRealtime
│   │   └── pages/           Login, Register, Dashboard, Board, 404
│   └── vercel.json
├── server/                  Express API + Socket.io (deploy to Render)
│   ├── src/
│   │   ├── models/          User, Board, Column, Task, Activity
│   │   ├── routes/          auth, boards, columns, tasks
│   │   ├── realtime/        socket auth, rooms, presence, event broadcasting
│   │   ├── middleware/      auth, validation, errors
│   │   └── utils/           access checks, schemas, tokens
│   ├── tests/
│   └── Dockerfile
├── render.yaml              One-click Render blueprint for the API
├── docker-compose.yml       Local MongoDB (and optional API container)
└── .github/workflows/ci.yml
```

---

## Run it on your computer

You need **Node.js 22+** and a **MongoDB** database. Either:
- free **MongoDB Atlas** (see step 1 of deployment below), or
- local Docker: `docker compose up -d mongo`

```bash
# 1. Install everything
npm run install:all

# 2. Configure environment variables
cp server/.env.example server/.env     # set MONGODB_URI and JWT_SECRET
cp client/.env.example client/.env     # VITE_API_URL=http://localhost:5000

# 3. (Optional) create demo data: demo@teamboard.dev / Password123
npm run seed

# 4. Start the API (port 5000) and the web app (port 5173) together
npm run dev
```

Open http://localhost:5173. To see real time in action, sign in as `demo@teamboard.dev` in one browser and `alex@teamboard.dev` in another (or a private window), then open the same board.

On Windows PowerShell, use `copy` instead of `cp`.

### Tests

```bash
npm --prefix server test   # API tests (start an in-memory MongoDB automatically)
npm --prefix client test   # UI and logic tests
npm --prefix client run lint
```

If your network blocks the in-memory MongoDB download, point the API tests at any MongoDB you have:
`MONGODB_TEST_URI=mongodb://127.0.0.1:27017/teamboard-test npm --prefix server test` (the test database is wiped on each run).

---

## Deploy (free)

Vercel runs short-lived serverless functions, which **can't hold the always-open WebSocket connections** real-time apps need. So the app is split, which is the standard setup:

| Part | Host | Free tier |
|---|---|---|
| Database | MongoDB Atlas | M0 cluster |
| API + Socket.io (`server/`) | Render | Web service (sleeps after 15 min idle; first request then takes ~30 s) |
| Web app (`client/`) | Vercel | Hobby |

### Step 0: Put the code on GitHub
Create a new GitHub repository and push this folder to it.

### Step 1: MongoDB Atlas
1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster.
2. **Database Access**: add a user with a password.
3. **Network Access**: add `0.0.0.0/0` (needed because Render's IPs change).
4. **Connect → Drivers**: copy the connection string, put your password in it, and add a database name, for example:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/teamboard?retryWrites=true&w=majority`

### Step 2: API on Render
1. Sign up at https://render.com with GitHub.
2. **New → Blueprint**, pick your repo (Render reads `render.yaml`).
3. When asked, set:
   - `MONGODB_URI`: the Atlas string from step 1
   - `CLIENT_ORIGIN`: put `http://localhost:5173` for now; you'll change it in step 4
4. Deploy, then open `https://<your-service>.onrender.com/api/health`. You should see `"db":"connected"`.

<details>
<summary>Manual setup without the blueprint</summary>

New → Web Service → your repo, then:
- Root directory: `server`
- Build command: `npm ci --include=dev && npm run build`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (a long random string), `CLIENT_ORIGIN`
</details>

### Step 3: Web app on Vercel
1. Sign up at https://vercel.com with GitHub and click **Add New → Project**, then import your repo.
2. Set **Root Directory** to `client`. Vercel detects Vite automatically.
3. Add the environment variable `VITE_API_URL` = `https://<your-service>.onrender.com` (no trailing slash).
4. Click **Deploy**. `vercel.json` already handles page refreshes on routes like `/boards/123`.

### Step 4: Connect them
In Render, change `CLIENT_ORIGIN` to your Vercel URL, for example `https://teamboard-yourname.vercel.app`. To allow several URLs, separate them with commas. Save; Render redeploys automatically.

Done. Sign up on your Vercel URL, create a board, and open it in two browsers to watch updates appear live.

### Troubleshooting
| Problem | Fix |
|---|---|
| "Cannot reach the server" | Render may be waking up (wait ~30 s), or `VITE_API_URL` is wrong. Redeploy Vercel after changing it. |
| CORS error in the browser console | `CLIENT_ORIGIN` on Render must exactly match your Vercel URL (https, no trailing slash). |
| Header shows **Offline** | Same as above: the socket uses the same URL and CORS rules. |
| `"db":"disconnected"` on /api/health | Check `MONGODB_URI` and Atlas Network Access (`0.0.0.0/0`). |

---

## API reference

All routes except register and login need `Authorization: Bearer <token>`.

| Method | Route | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create account → `{ token, user }` |
| POST | `/api/auth/login` | public | Sign in → `{ token, user }` |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/boards` | user | My boards with task counts |
| POST | `/api/boards` | user | Create board (with 4 default columns) |
| GET | `/api/boards/:id` | member | Board, columns and tasks |
| PATCH | `/api/boards/:id` | admin | Update title, description, colour |
| DELETE | `/api/boards/:id` | owner | Delete board and everything in it |
| POST | `/api/boards/:id/members` | admin | Invite by email |
| PATCH | `/api/boards/:id/members/:userId` | admin | Change role |
| DELETE | `/api/boards/:id/members/:userId` | admin / self | Remove member or leave |
| GET | `/api/boards/:id/activity` | member | Latest 50 activity entries |
| POST | `/api/boards/:id/columns` | member | Add column |
| PATCH | `/api/columns/:id` | member | Rename or reorder column |
| DELETE | `/api/columns/:id` | admin | Delete column and its tasks |
| POST | `/api/boards/:id/tasks` | member | Create task |
| PATCH | `/api/tasks/:id` | member | Edit or move task (`columnId`, `position`) |
| DELETE | `/api/tasks/:id` | member | Delete task |
| GET | `/api/health` | public | Health and database status |

**Socket.io events.** The client connects with `auth: { token }`, then emits `board:join` with a board id. The server pushes `board:event` (`task:created`, `task:updated`, `task:deleted`, `column:*`, `board:updated`, `board:deleted`, `member:removed`, `activity:created`) and `presence`. The client that made a change sends its socket id in the `X-Socket-Id` header, so it isn't echoed back to itself.

---

## Design decisions (good to explain in interviews)

- **Fractional ordering.** Each task has a float `position`. A move sets it to the midpoint of its new neighbours, so only one document is written per drag, never the whole column.
- **Optimistic updates with rollback.** RTK Query `onQueryStarted` patches the cache first and calls `undo()` if the request fails.
- **The socket writes straight into the RTK Query cache.** Incoming events update the cached board with `updateQueryData`, so there are no extra refetches. After a reconnect, the board refetches once to catch anything missed.
- **One auth model for REST and WebSockets.** The same JWT is verified in Express middleware and in the Socket.io handshake, and room joins re-check board membership.
