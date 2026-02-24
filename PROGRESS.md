# Builder Platform — Progress & Planning Document

> **Purpose**: Complete handoff document. Read this before starting work on any new machine or session.
> **Last updated**: 2026-02-24
> **Current phase**: Phase 1A-G — All code written, backend deps installed, frontend needs `npm install` (disk was full)

---

## 🧠 What Is Builder Platform?

A web-based internal operations dashboard for managing **NOVUS** — a WhatsApp automation SaaS. Think of it as a self-hosted Heroku dashboard + Datadog + PagerDuty, but purpose-built for NOVUS.

**Why it exists**: Currently managing NOVUS requires SSHing into the server manually for every deployment, log check, restart, or metric query. Builder Platform gives a clean UI for all of this.

**Connection model**: Builder Platform SSHes into NOVUS servers to run commands, reads `/proc/` files for metrics, streams Docker logs, and will trigger deployments via git pull + pm2/docker restart.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend runtime | Node.js 22 + TypeScript |
| Backend framework | Express 4 |
| Real-time | socket.io 4 (WebSocket) |
| SSH client | ssh2 |
| Database | SQLite via better-sqlite3 |
| Auth | JWT (15m access + 7d refresh tokens) |
| Frontend framework | React 19 + Vite 6 |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix UI) |
| State management | Zustand 5 |
| Charts | Recharts 2 |
| Log virtual scroll | react-virtuoso |
| HTTP client | Axios |
| Containerization | Docker + docker-compose |

---

## 📁 Complete File Structure

```
builder-platform/
├── PROGRESS.md                          ← this file
├── .env.example                         ← root secrets template for docker-compose
├── docker-compose.yml                   ← runs full stack (backend + frontend nginx)
│
├── backend/
│   ├── package.json                     ✅ deps installed (node_modules exists)
│   ├── tsconfig.json
│   ├── nodemon.json                     ← dev watch config (runs tsx src/server.ts)
│   ├── .env.example                     ← backend env template
│   ├── Dockerfile
│   └── src/
│       ├── server.ts                    ← entry point: HTTP + socket.io + cron
│       ├── app.ts                       ← Express app, middleware, routes
│       ├── config/
│       │   └── env.ts                   ← Zod-validated env vars (fails fast if missing)
│       ├── db/
│       │   ├── index.ts                 ← SQLite singleton, WAL mode, migration runner
│       │   └── migrations/
│       │       ├── 001_create_users.sql
│       │       ├── 002_create_refresh_tokens.sql
│       │       ├── 003_create_servers.sql
│       │       └── 004_create_snapshots.sql
│       ├── middleware/
│       │   ├── auth.ts                  ← JWT Bearer verify, requireAuth, requireAdmin
│       │   ├── errorHandler.ts          ← global Express error handler
│       │   └── validate.ts              ← Zod request body/query validators
│       ├── routes/
│       │   ├── index.ts                 ← route aggregator
│       │   ├── auth.routes.ts           ← POST /login, /refresh, /logout
│       │   ├── servers.routes.ts        ← CRUD + test-connection
│       │   ├── metrics.routes.ts        ← GET /latest, GET /history
│       │   ├── containers.routes.ts     ← GET /:serverId
│       │   └── logs.routes.ts           ← GET /:serverId/:containerId (REST fallback)
│       ├── services/
│       │   ├── auth/
│       │   │   └── AuthService.ts       ← login, refresh, logout, createUser
│       │   ├── ssh/
│       │   │   ├── SSHConnectionPool.ts ← persistent ssh2 clients, reconnect backoff ⭐
│       │   │   ├── SSHCommandRunner.ts  ← exec() → Promise<string>
│       │   │   └── SSHStreamRunner.ts   ← spawn() → EventEmitter (for log streaming)
│       │   ├── metrics/
│       │   │   ├── CpuParser.ts         ← parses /proc/stat delta → per-core %
│       │   │   ├── MemoryParser.ts      ← parses `free -m` output
│       │   │   ├── DiskParser.ts        ← parses `df -h` output
│       │   │   ├── NetworkParser.ts     ← parses /proc/net/dev delta → bytes/sec
│       │   │   ├── MetricsCollector.ts  ← orchestrates all 4 parsers for one run
│       │   │   └── MetricsScheduler.ts  ← per-server setInterval, ref-counted ⭐
│       │   ├── containers/
│       │   │   ├── ContainerService.ts  ← docker ps + docker stats, plus scheduler
│       │   │   └── ContainerParser.ts   ← merges ps JSON + stats JSON
│       │   └── logs/
│       │       ├── LogStreamer.ts        ← SSH spawn docker logs --follow ⭐
│       │       └── LogParser.ts         ← detects level (ERROR/WARN/INFO/DEBUG)
│       ├── sockets/
│       │   ├── index.ts                 ← creates socket.io Server, two namespaces
│       │   ├── authMiddleware.ts        ← JWT verify on socket handshake
│       │   ├── metricsSocket.ts         ← /metrics namespace handler
│       │   └── logsSocket.ts            ← /logs namespace handler
│       ├── types/
│       │   ├── auth.types.ts
│       │   ├── server.types.ts
│       │   ├── metrics.types.ts
│       │   ├── container.types.ts
│       │   └── log.types.ts
│       └── utils/
│           ├── asyncHandler.ts          ← wraps async route handlers
│           ├── crypto.ts                ← AES-256-GCM encrypt/decrypt for SSH creds
│           └── logger.ts                ← pino logger (pretty in dev, JSON in prod)
│
└── frontend/
    ├── package.json                     ⚠️ node_modules NOT installed (disk was full)
    ├── vite.config.ts                   ← proxy: /api + /socket.io → localhost:3001
    ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
    ├── index.html
    ├── nginx.conf                       ← Docker prod: proxies /api + /socket.io to backend
    ├── Dockerfile
    ├── .env.example
    └── src/
        ├── main.tsx                     ← React root
        ├── App.tsx                      ← BrowserRouter, routes, ProtectedRoute
        ├── index.css                    ← Tailwind v4 + dark theme CSS vars
        ├── api/
        │   ├── client.ts                ← Axios instance, JWT refresh interceptor
        │   ├── auth.api.ts
        │   ├── servers.api.ts
        │   └── metrics.api.ts
        ├── sockets/
        │   ├── socketClient.ts          ← memoized socket.io-client instances
        │   ├── metricsSocket.ts         ← useMetricsSubscription() hook
        │   └── logsSocket.ts            ← useLogsSubscription() hook
        ├── stores/
        │   ├── authStore.ts             ← Zustand: user, tokens, login/logout
        │   ├── metricsStore.ts          ← rolling 60-point window per server
        │   ├── containerStore.ts        ← container list per server
        │   └── logsStore.ts             ← 2000-line circular buffer, pause/filter
        ├── components/
        │   ├── layout/
        │   │   ├── Layout.tsx           ← Sidebar + <Outlet />
        │   │   └── Sidebar.tsx          ← nav links, user info, logout
        │   ├── ui/                      ← shadcn-compatible base components
        │   │   ├── button.tsx
        │   │   ├── badge.tsx
        │   │   ├── card.tsx
        │   │   ├── input.tsx
        │   │   └── select.tsx
        │   ├── metrics/
        │   │   ├── MetricCard.tsx       ← single stat (value + status color)
        │   │   ├── CpuChart.tsx         ← LineChart per core, isAnimationActive=false
        │   │   ├── MemoryChart.tsx      ← AreaChart stacked (used/cached/free)
        │   │   ├── DiskChart.tsx        ← progress bars per partition
        │   │   └── NetworkChart.tsx     ← LineChart rx (green) + tx (red)
        │   ├── containers/
        │   │   ├── ContainerGrid.tsx    ← sorted grid (running first)
        │   │   ├── ContainerCard.tsx    ← CPU/mem bars, status, uptime
        │   │   └── ContainerStatusBadge.tsx
        │   └── logs/
        │       ├── LogViewer.tsx        ← react-virtuoso + filter + toolbar
        │       ├── LogLine.tsx          ← color-coded by level, React.memo
        │       └── LogToolbar.tsx       ← pause/resume/clear/download
        ├── pages/
        │   ├── LoginPage.tsx            ← centered dark form
        │   ├── DashboardPage.tsx        ← landing with feature cards
        │   ├── MonitoringPage.tsx       ← server selector + all charts + logs ⭐
        │   └── ServersPage.tsx          ← CRUD + test-connection + SSH key form
        ├── router/
        │   └── ProtectedRoute.tsx       ← redirects to /login if not authenticated
        ├── lib/
        │   ├── utils.ts                 ← cn() tailwind merge
        │   ├── formatters.ts            ← formatBytes, formatMB, formatPercent, etc.
        │   └── constants.ts             ← chart colors, log level colors, limits
        └── types/                       ← mirrors backend types
            ├── metrics.types.ts
            ├── container.types.ts
            ├── log.types.ts
            └── api.types.ts
```

---

## ✅ COMPLETED (Phase 1)

### Backend — 100% written, deps installed

- [x] **Project scaffold** — package.json, tsconfig.json, nodemon.json
- [x] **Environment config** — Zod-validated env.ts (crashes on startup if secrets missing)
- [x] **Database layer** — SQLite with WAL mode, foreign keys, auto-migration runner
- [x] **4 migration files** — users, refresh_tokens, servers+ssh_credentials, metric/container snapshots
- [x] **Auth system** — bcrypt login, JWT 15m access + 7d refresh with rotation, rate limiting (10 req/15min)
- [x] **SSH credential encryption** — AES-256-GCM, stored encrypted, decrypted only in-memory
- [x] **SSH connection pool** — persistent per-server connections, exponential backoff reconnect (1s → 30s)
- [x] **SSH command runner** — exec → Promise<string> with timeout
- [x] **SSH stream runner** — spawn → EventEmitter with line events (for docker logs --follow)
- [x] **CPU parser** — reads /proc/stat twice 1s apart, calculates delta per-core %
- [x] **Memory parser** — parses `free -m` output
- [x] **Disk parser** — parses `df -h`, skips tmpfs/devtmpfs
- [x] **Network parser** — reads /proc/net/dev twice, calculates bytes/sec delta
- [x] **MetricsCollector** — orchestrates all 4 parsers + persists to DB
- [x] **MetricsScheduler** — reference-counted per-server setInterval, stops when no subscribers
- [x] **ContainerService** — docker ps + docker stats merged, plus scheduler
- [x] **ContainerParser** — parses JSON lines from docker, handles mem/cpu/net string formats
- [x] **LogStreamer** — SSH spawn docker logs --follow, emits per-line to socket.io room
- [x] **LogParser** — detects ERROR/WARN/INFO/DEBUG via regex, extracts Docker timestamps
- [x] **Socket.io /metrics namespace** — subscribe/unsubscribe with room-based reference counting
- [x] **Socket.io /logs namespace** — start/stop stream, auto-stop when last client leaves
- [x] **All REST routes** — auth, servers CRUD, metrics history, containers, logs fallback
- [x] **Graceful shutdown** — disconnects SSH pool, closes DB on SIGTERM/SIGINT
- [x] **Nightly cleanup cron** — purges metric snapshots >24h, expired tokens
- [x] **First-boot seed** — creates `admin/admin` if no users exist, logs a warning
- [x] **Dockerfiles** — backend (node:22-alpine + tsx), frontend (nginx serving Vite build)
- [x] **docker-compose.yml** — backend + frontend + shared SQLite volume

### Frontend — 100% written, deps NOT yet installed

- [x] **Vite + React 19 + TypeScript scaffold** — manual (npm create failed, disk full)
- [x] **Tailwind v4 + dark theme** — CSS custom properties, dark color scheme
- [x] **Auth flow** — LoginPage, authStore (Zustand + persist), Axios interceptor auto-refresh
- [x] **Protected routing** — ProtectedRoute redirects to /login
- [x] **Sidebar layout** — active nav highlighting, user info, logout
- [x] **Socket client factory** — memoized per-namespace, injects JWT from authStore
- [x] **Metrics store** — rolling 60-point window, Zustand
- [x] **Container store** — latest containers per server
- [x] **Logs store** — 2000-line circular buffer, pause flag, filtered getter
- [x] **CpuChart** — Recharts LineChart, per-core or average, isAnimationActive=false
- [x] **MemoryChart** — Recharts AreaChart stacked (used/cached/free)
- [x] **DiskChart** — progress bars per partition, color-coded by use%
- [x] **NetworkChart** — Recharts LineChart, rx (green) + tx (red), dynamic unit formatting
- [x] **MetricCard** — headline stat with ok/warn/critical color states
- [x] **ContainerGrid** — sorted grid (running first), click to open logs
- [x] **ContainerCard** — status badge, CPU/mem progress bars, restart counter
- [x] **LogViewer** — react-virtuoso virtual scroll, filters, auto-scroll, pause/resume
- [x] **LogLine** — color-coded by level, React.memo
- [x] **LogToolbar** — pause, clear, download as .txt
- [x] **MonitoringPage** — server selector, summary cards, all charts, container grid, log viewer
- [x] **ServersPage** — add server form (SSH key or password), test connection, delete
- [x] **DashboardPage** — landing with feature cards

---

## ⚠️ IMMEDIATE NEXT STEP (do this first on new machine)

### 1. Install frontend dependencies
```bash
cd /path/to/builder-platform/frontend
npm install
```

### 2. Create backend `.env`
```bash
cd backend
cp .env.example .env
```
Edit `.env` and fill in the generated secrets:
```bash
# Run these to generate values:
openssl rand -hex 64   # use for JWT_SECRET
openssl rand -hex 64   # use for JWT_REFRESH_SECRET
openssl rand -hex 32   # use for ENCRYPTION_KEY (must be exactly 64 hex chars = 32 bytes)
```

Your `backend/.env` should look like:
```
PORT=3001
NODE_ENV=development
DATABASE_PATH=./data/builder.db
JWT_SECRET=<64-char hex>
JWT_REFRESH_SECRET=<64-char hex>
ENCRYPTION_KEY=<64-char hex>
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=info
```

### 3. Run in development
```bash
# Terminal 1 — backend
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

### 4. First login
- Open `http://localhost:5173`
- Login: `admin` / `admin`
- Go to **Servers** → **Add Server** → enter your NOVUS server IP + SSH private key
- Click **Test Connection** — should show latency in ms
- Go to **Monitoring** → select server → metrics charts appear within 3 seconds

---

## 🔴 WHAT'S LEFT TO BUILD

### Phase 2 — Deployment Pipeline (Tier 1 remaining)

#### 2.1 One-Click Deployment
**New files needed:**
- `backend/src/services/deployment/DeploymentService.ts`
  - SSH into server, run: `git pull origin main`, `npm install`, `pm2 restart all` (or `docker-compose up -d --build`)
  - Emit progress events via socket.io `/deployments` namespace
- `backend/src/services/deployment/DeploymentHistory.ts`
  - New DB table: `deployments` (id, server_id, status, commit_hash, deployed_by, started_at, finished_at, log)
- `backend/src/routes/deployments.routes.ts`
- `backend/src/sockets/deploymentsSocket.ts`
- `frontend/src/pages/DeploymentPage.tsx`
- `frontend/src/components/deployment/DeploymentProgress.tsx` — live log stream during deploy
- `frontend/src/components/deployment/DeploymentHistory.tsx` — table of past deploys

**New DB migration needed:**
```sql
CREATE TABLE deployments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  server_id   INTEGER NOT NULL REFERENCES servers(id),
  status      TEXT NOT NULL DEFAULT 'pending',  -- pending|running|success|failed
  commit_hash TEXT,
  deployed_by INTEGER REFERENCES users(id),
  branch      TEXT NOT NULL DEFAULT 'main',
  log         TEXT,
  started_at  DATETIME NOT NULL DEFAULT (datetime('now')),
  finished_at DATETIME
);
```

**Socket events needed:**
```
/deployments namespace:
  C→S: start_deployment  { serverId, branch }
  S→C: deployment_log    { deploymentId, line, timestamp }
  S→C: deployment_status { deploymentId, status, message }
  S→C: deployment_done   { deploymentId, success, duration_ms }
```

#### 2.2 Rollback
- `DeploymentService.rollback(serverId, deploymentId)` — SSH + `git checkout <hash>` + restart
- One-click rollback button in DeploymentHistory component

#### 2.3 Environment Variables Editor
- New page: `frontend/src/pages/EnvVarsPage.tsx`
- Backend: read/write `.env` file on server via SSH (`cat .env`, write back)
- Encrypt env values at rest in DB for staging/dev environments

---

### Phase 3 — Load Testing (Tier 2)

**New files needed:**
- `backend/src/services/loadtest/LoadTestRunner.ts`
  - SSH into server, run k6 or Artillery script
  - Stream output back via WebSocket
- `backend/src/services/loadtest/LoadTestParser.ts` — parse k6/Artillery output to structured results
- `frontend/src/pages/LoadTestPage.tsx`
- `frontend/src/components/loadtest/LoadTestConfig.tsx` — configure users/duration/scenario
- `frontend/src/components/loadtest/LoadTestProgress.tsx` — live metrics during test
- `frontend/src/components/loadtest/LoadTestReport.tsx` — results with charts

**k6 preset scripts needed** (stored in `backend/src/services/loadtest/scenarios/`):
- `user-registration.js`
- `bot-creation.js`
- `message-sending.js`

---

### Phase 4 — Alerts System (Tier 1 remaining)

**New files needed:**
- `backend/src/services/alerts/AlertEvaluator.ts`
  - Runs on every metrics_snapshot event from MetricsScheduler
  - Checks: CPU > threshold, memory > threshold, disk > threshold, error rate > threshold
- `backend/src/services/alerts/AlertNotifier.ts`
  - Email via nodemailer
  - (Later) WhatsApp via NOVUS API
- New DB migrations:
  ```sql
  CREATE TABLE alert_rules (id, server_id, metric, operator, threshold, channel, is_active);
  CREATE TABLE alert_events (id, rule_id, triggered_at, resolved_at, value);
  ```
- `backend/src/routes/alerts.routes.ts`
- `frontend/src/pages/AlertsPage.tsx`

---

### Phase 5 — Health Checks & Predictive Analytics (Tier 1 / Tier 3)

- `backend/src/services/health/HealthChecker.ts` — ping services, check API endpoints
- `backend/src/services/health/PredictiveAnalyzer.ts`
  - Disk full prediction: linear extrapolation from last 7 days of disk snapshots
  - Memory leak detection: detect monotonically increasing memory over time
- `frontend/src/pages/HealthPage.tsx` — overall health score, predictive alerts

---

### Phase 6 — Database Management (Tier 2)

- `backend/src/services/database/DatabaseService.ts`
  - SSH + run psql commands
  - Trigger pg_dump backup to file
- `backend/src/routes/database.routes.ts`
- `frontend/src/pages/DatabasePage.tsx`
  - Query console (basic SQL runner)
  - Backup trigger
  - Slow query log viewer

---

### Phase 7 — Code Editor + File Explorer (Tier 1)

**Heaviest feature — needs careful planning:**
- Monaco Editor in browser (install `@monaco-editor/react`)
- Backend: SSH file read/write (`cat <file>`, write via heredoc or sftp)
- `backend/src/services/files/FileService.ts` — list directory, read file, write file, create, delete
- `frontend/src/pages/EditorPage.tsx`
- `frontend/src/components/editor/FileTree.tsx` — recursive tree, click to open
- `frontend/src/components/editor/MonacoEditor.tsx` — wrapper with save (Ctrl+S)

---

## 🗄️ Database Tables (Current)

| Table | Purpose | Status |
|-------|---------|--------|
| `users` | Auth users | ✅ Done |
| `refresh_tokens` | JWT rotation | ✅ Done |
| `servers` | Server registry | ✅ Done |
| `ssh_credentials` | Encrypted SSH auth | ✅ Done |
| `metric_snapshots` | Historical metrics (24h TTL) | ✅ Done |
| `container_snapshots` | Historical container state (24h TTL) | ✅ Done |
| `schema_migrations` | Migration tracking | ✅ Auto-created |
| `deployments` | Deployment history + logs | ❌ Not yet |
| `alert_rules` | Alert configuration | ❌ Not yet |
| `alert_events` | Alert fire history | ❌ Not yet |

---

## 🔌 API Endpoints (Current)

| Method | Path | Auth | Status |
|--------|------|------|--------|
| POST | `/api/auth/login` | No | ✅ |
| POST | `/api/auth/refresh` | No | ✅ |
| POST | `/api/auth/logout` | Yes | ✅ |
| GET | `/api/servers` | Yes | ✅ |
| POST | `/api/servers` | Admin | ✅ |
| GET | `/api/servers/:id` | Yes | ✅ |
| PUT | `/api/servers/:id` | Admin | ✅ |
| DELETE | `/api/servers/:id` | Admin | ✅ |
| POST | `/api/servers/:id/test-connection` | Yes | ✅ |
| GET | `/api/metrics/:serverId/latest` | Yes | ✅ |
| GET | `/api/metrics/:serverId/history` | Yes | ✅ |
| GET | `/api/containers/:serverId` | Yes | ✅ |
| GET | `/api/logs/:serverId/:containerId` | Yes | ✅ |
| GET | `/health` | No | ✅ |
| — | `/api/deployments/*` | — | ❌ Not yet |
| — | `/api/alerts/*` | — | ❌ Not yet |
| — | `/api/database/*` | — | ❌ Not yet |
| — | `/api/files/*` | — | ❌ Not yet |

---

## 🔁 Socket.io Events (Current)

### Namespace `/metrics`
| Direction | Event | Status |
|-----------|-------|--------|
| C→S | `subscribe_metrics` | ✅ |
| C→S | `unsubscribe_metrics` | ✅ |
| C→S | `subscribe_containers` | ✅ |
| C→S | `unsubscribe_containers` | ✅ |
| S→C | `metrics_snapshot` | ✅ |
| S→C | `containers_snapshot` | ✅ |
| S→C | `metrics_error` | ✅ |

### Namespace `/logs`
| Direction | Event | Status |
|-----------|-------|--------|
| C→S | `start_log_stream` | ✅ |
| C→S | `stop_log_stream` | ✅ |
| S→C | `log_line` | ✅ |
| S→C | `log_stream_ready` | ✅ |
| S→C | `log_stream_error` | ✅ |
| S→C | `log_stream_ended` | ✅ |

### Namespace `/deployments` (not yet)
| Direction | Event | Status |
|-----------|-------|--------|
| C→S | `start_deployment` | ❌ |
| S→C | `deployment_log` | ❌ |
| S→C | `deployment_done` | ❌ |

---

## 🐛 Known Issues / Things to Watch

1. **`noUnusedLocals` in frontend tsconfig** — a few files import types that may show unused variable warnings. If TypeScript build fails, temporarily set `"noUnusedLocals": false` in `tsconfig.app.json`.

2. **MetricsScheduler ref-counting on disconnect** — The disconnect handler in `metricsSocket.ts` reads room size *after* the socket has already left, so the count may always be 0. This means polling stops aggressively. A small fix is to read room size *before* socket leave — or simply restart polling on next subscribe.

3. **`df -h --output=target,size,used,pcent`** — The `--output` flag is GNU/Linux specific. On some minimal Alpine/BusyBox setups it may not work. The DiskParser has a fallback to plain `df -h` parsing.

4. **SSH key format** — The `ssh2` library expects OpenSSH PEM format. Keys generated with `ssh-keygen -t ed25519` or `ssh-keygen -t rsa` work. If using `.ppk` (PuTTY format), convert first with `puttygen`.

5. **Docker socket access** — `docker ps` and `docker stats` commands assume the SSH user has Docker access (is in the `docker` group, or is root).

6. **Frontend Tailwind v4** — Uses the new `@import "tailwindcss"` syntax and `@tailwindcss/vite` plugin. Does NOT use `tailwind.config.js`. The CSS variables in `index.css` define the full theme.

---

## 🚀 How to Run (Full Guide)

### Development

```bash
# Clone on new machine
git clone https://github.com/akash210914/builder-platform.git
cd builder-platform

# Backend setup
cd backend
cp .env.example .env
# Fill in .env — see "IMMEDIATE NEXT STEP" section above
npm install   # already done but run if node_modules missing
npm run dev   # starts on port 3001, watch mode

# Frontend setup (new terminal)
cd frontend
npm install   # REQUIRED — not yet done
npm run dev   # starts on port 5173
```

### Production (Docker)

```bash
cp .env.example .env
# Fill in JWT_SECRET, JWT_REFRESH_SECRET, ENCRYPTION_KEY in .env

docker compose up -d --build
# Frontend: http://localhost:3000
# Backend:  http://localhost:3001
```

### First Login
1. Navigate to `http://localhost:5173` (dev) or `http://localhost:3000` (docker)
2. Username: `admin`, Password: `admin`
3. **Change password immediately** — go to Settings (page not yet built, edit DB directly or add to API)
4. Go to **Servers** → **Add Server**
5. Enter NOVUS server host + SSH private key (PEM format)
6. Click **Test Connection** — should show green checkmark + latency
7. Go to **Monitoring** → select server → metrics start streaming

---

## 📦 Key Dependencies Reference

### Backend
```
express         HTTP server
socket.io       WebSocket (real-time metrics + logs)
ssh2            SSH client (metrics collection, log streaming)
better-sqlite3  SQLite database (sync, fast, zero-config)
jsonwebtoken    JWT sign/verify
bcryptjs        Password hashing
zod             Runtime validation (env + request bodies)
pino            Structured logging
node-cron       Nightly cleanup job
cors, helmet    Security middleware
express-rate-limit  Auth brute-force protection
tsx             TypeScript execution (no build step in dev)
```

### Frontend
```
react + react-dom         UI framework
react-router-dom          SPA routing
zustand                   State management (auth, metrics, logs stores)
socket.io-client          WebSocket client
axios                     HTTP client (with JWT refresh interceptor)
recharts                  Charts (CPU, memory, network)
react-virtuoso            Virtual scroll for log viewer
tailwindcss @4            CSS framework
@tailwindcss/vite         Tailwind v4 Vite plugin
class-variance-authority  shadcn/ui CVA for variants
@radix-ui/*               Accessible UI primitives (select, dialog, etc.)
lucide-react              Icons
date-fns                  Date formatting
```

---

## 🗺️ Full Feature Roadmap

### ✅ Tier 1 — DONE
- [x] Real-time metrics dashboard (CPU, memory, disk, network)
- [x] Service health (Docker container status)
- [x] Live log viewer with filtering
- [x] Server management (SSH credentials)

### 🔲 Tier 1 — REMAINING
- [ ] One-click deployment + progress tracking
- [ ] Rollback functionality
- [ ] Deployment history
- [ ] Basic email alerts (threshold-based)
- [ ] Environment variables editor
- [ ] Database backup (manual trigger)
- [ ] Feature flag toggle (basic on/off)

### 🔲 Tier 2
- [ ] Load testing (k6/Artillery, built-in)
- [ ] Load test results + bottleneck report
- [ ] Pre/post deployment checks
- [ ] Blue-green deployment
- [ ] Log analytics (error trends, top errors)
- [ ] Performance analysis (slow queries, auto-detect issues)
- [ ] Incident dashboard + guided resolution
- [ ] Cache management (Redis flush/stats)
- [ ] Database operations (query console, migrations)
- [ ] Post-mortem reports

### 🔲 Tier 3
- [ ] Auto-scaling
- [ ] Server migration (zero-downtime)
- [ ] Predictive analytics (disk full prediction, memory leak detection)
- [ ] Self-healing rules (auto-restart on crash)
- [ ] A/B testing
- [ ] Cost tracking + optimization
- [ ] Security scanning
- [ ] Team collaboration (comments, notifications)
- [ ] Custom dashboards

### 🔲 Tier 4 (Future)
- [ ] Web-based terminal (xterm.js + SSH)
- [ ] Public status page
- [ ] API playground (test NOVUS APIs)
- [ ] Database GUI explorer
- [ ] Git branch management
- [ ] Canary deployments
- [ ] AI-powered insights
