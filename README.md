# JobAssign – Full Stack Task Assignment App

A company task management system where **managers** assign tasks to **developers** and **testers**. Progress is driven by subtasks and updates in **real time** via Socket.io.

## Tech Stack

- **Frontend:** React, React Router, Socket.io-client, Vite
- **Backend:** Node.js, Express
- **Database:** MongoDB (use MongoDB Compass or any MongoDB instance)
- **Auth:** JWT
- **Real-time:** Socket.io

## Prerequisites

- Node.js 18+
- MongoDB running locally (e.g. `mongodb://localhost:27017`) or a remote URI

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create a `.env` file (copy from `.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/jobbyassign
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

Start the server:

```bash
npm run dev
```

The API runs at `http://localhost:5000`. On first run, if the database is empty, default users are created:

| Role      | Email                 | Password   |
|-----------|------------------------|------------|
| Manager   | manager@company.com   | manager123 |
| Developer | developer@company.com | dev123     |
| Tester   | tester@company.com   | tester123  |

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:3000` and proxies `/api` and `/socket.io` to the backend.

### 3. MongoDB

Ensure MongoDB is running. With MongoDB Compass, connect to `mongodb://localhost:27017` and create a database `jobbyassign` (or use the same name as in `MONGODB_URI`). The backend will create collections automatically.

## Features

- **Manager:** Add developers/testers, create tasks with subtasks, assign developer & tester, deadline. View all tasks and real-time progress.
- **Developer:** View assigned tasks, complete manager subtasks (checkboxes), send task to tester when all are done. See bug reports and resume task when sent back.
- **Tester:** View tasks in testing, add testing subtasks, tick them, then either send a bug message back to developer or approve task (with optional success message).

## Workflow

1. Manager creates task and subtasks, assigns developer and tester.
2. Developer completes subtasks; progress % updates in real time.
3. Developer sends task to tester → status **Testing**.
4. Tester adds testing subtasks, completes them, then either:
   - **Send Error to Developer** → status **Bug Found**; developer sees message and can resume.
   - **Approve Task** → status **Completed**; manager and developer see result.

## API Overview

- `POST /api/auth/login` – Login (email, password)
- `GET /api/auth/me` – Current user (JWT)
- `GET/POST /api/users` – List / add employees (manager)
- `GET/POST/PATCH /api/tasks` – Tasks + stats (manager)
- `GET/POST/PATCH /api/subtasks` – Subtasks
- `GET/POST /api/bug-reports` – Bug reports

All except login require `Authorization: Bearer <token>`.
