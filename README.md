# Ethara — Team Task Manager

A full-stack team collaboration platform with role-based access control, project management, and real-time task tracking.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js · Express · Sequelize ORM |
| Database | PostgreSQL |
| Frontend | React · Vite · Recharts |
| Auth | JWT (jsonwebtoken · bcryptjs) |
| Deploy | Railway |

## Features

- 🔐 **Authentication** — JWT-based signup/login; first user becomes admin
- 🎭 **Role-Based Access** — Global `admin`/`member` roles + per-project `admin`/`member`/`viewer`
- 📁 **Projects** — Create, edit, delete projects; assign team members; color coding
- ✅ **Tasks** — Full CRUD; status (To Do / In Progress / In Review / Done); priority levels; assignees; due dates; tags
- 📊 **Dashboard** — Task status chart, overdue alerts, my tasks, recent activity, team overview
- 🗂 **Kanban Board** — Drag-free column view per project with inline status updates
- 👥 **Team Management** — Admin can change roles, activate/deactivate, delete users

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your DB credentials and JWT secret
npm run dev       # starts on http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev       # starts on http://localhost:3000
```

The Vite dev server proxies `/api` → `http://localhost:5000` automatically.

## Deployment on Railway

1. Push this repository to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**
3. Add a **PostgreSQL** database plugin
4. Create two services from the repo: **backend** (root: `backend/`) and **frontend** (root: `frontend/`)
5. Set environment variables:

**Backend:**
```
DATABASE_URL   = (auto-filled by Railway Postgres plugin)
JWT_SECRET     = (generate a strong random string)
JWT_EXPIRES_IN = 7d
NODE_ENV       = production
CLIENT_URL     = https://<your-frontend>.up.railway.app
```

**Frontend:**
```
VITE_API_URL = https://<your-backend>.up.railway.app/api
```

6. Deploy → both services go live!

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Register new user |
| POST | `/api/auth/login` | — | Login |
| GET | `/api/auth/me` | ✅ | Get current user |
| GET | `/api/dashboard` | ✅ | Dashboard stats |
| GET/POST | `/api/projects` | ✅ | List / create projects |
| GET/PUT/DELETE | `/api/projects/:id` | ✅ | Project CRUD |
| POST | `/api/projects/:id/members` | ✅ Admin | Add member |
| DELETE | `/api/projects/:id/members/:userId` | ✅ Admin | Remove member |
| GET/POST | `/api/tasks` | ✅ | List / create tasks |
| GET/PUT/DELETE | `/api/tasks/:id` | ✅ | Task CRUD |
| GET | `/api/users` | ✅ Admin | List all users |
| PUT | `/api/users/:id` | ✅ | Update user |
| DELETE | `/api/users/:id` | ✅ Admin | Delete user |
