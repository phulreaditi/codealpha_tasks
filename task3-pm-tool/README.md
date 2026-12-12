# Task 3: Flowboard — Project Management Tool

Features: sign up / log in, create projects, invite teammates by email, task board (To do / In progress / Done), drag-and-drop, assign tasks, due dates, comments on tasks, notifications, and **real-time updates with Socket.io** (bonus).

## Setup
```bash
# 1. Server
cd server
copy .env.example .env      # Windows (Mac/Linux: cp)
# open .env: paste your MongoDB URI, database name codealpha_pm
npm install
npm run seed                # demo users: ava@demo.com / demo1234
npm run dev                 # http://localhost:5002

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5175
```

## REST API (all need a login token except auth)
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /login | Create account / log in |
| GET, POST | /api/projects | My projects / create |
| GET, DELETE | /api/projects/:id | Board data / delete (owner) |
| POST | /api/projects/:id/members | Add member by email (owner) |
| DELETE | /api/projects/:id/members/:userId | Remove member (owner) |
| POST | /api/projects/:id/tasks | Create task |
| PUT, DELETE | /api/tasks/:id | Update (status, assignee, due date…) / delete |
| GET, POST | /api/tasks/:id/comments | Task comments |
| GET | /api/notifications | My notifications |
| POST | /api/notifications/read-all | Mark all read |

## Real-time events (Socket.io)
Server → client: `task:created`, `task:updated`, `task:deleted`, `comment:created`, `project:updated`, `project:removed`, `notification`.
Client → server: `project:join` (members only), `project:leave`. Connections must present a valid JWT.
