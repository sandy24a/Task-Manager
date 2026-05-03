# TaskFlow - Project Management App

## Overview

Full-stack project management web application with role-based access control (Admin and Member roles). Built with React + Vite frontend and Express backend, using PostgreSQL + Drizzle ORM.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS
- **Routing**: wouter
- **Auth**: JWT (jsonwebtoken) + bcryptjs

## Architecture

- `artifacts/api-server` — Express REST API backend
- `artifacts/project-manager` — React + Vite frontend (at `/`)
- `lib/api-spec` — OpenAPI spec (source of truth)
- `lib/api-client-react` — Generated React Query hooks (from Orval)
- `lib/api-zod` — Generated Zod validation schemas (from Orval)
- `lib/db` — Drizzle ORM schema and DB connection

## Features

- **Authentication**: JWT signup/login with bcrypt password hashing
- **Role-based access**: Admin (full CRUD) and Member (view + update task status)
- **Projects**: Create, view, update, delete; add/remove members
- **Tasks**: Full CRUD with title, description, status, priority, due date, assignee
- **Dashboard**: Admin sees global stats; Member sees personal task overview
- **Users**: Admin can manage users and update roles

## Database Schema

- `users` — id, name, email, password, role, createdAt
- `projects` — id, name, description, createdBy, createdAt
- `project_members` — id, projectId, userId
- `tasks` — id, title, description, status, priority, dueDate, projectId, assignedTo, createdBy, createdAt

## API Routes

- `POST /api/auth/signup` — Register new user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user (JWT required)
- `GET /api/users` — List all users (admin only)
- `PUT /api/users/:id` — Update user role (admin only)
- `GET /api/projects` — List projects (admin: all; member: assigned)
- `POST /api/projects` — Create project (admin only)
- `GET /api/projects/:id` — Project detail with members + tasks
- `PUT /api/projects/:id` — Update project (admin only)
- `DELETE /api/projects/:id` — Delete project (admin only)
- `POST /api/projects/:id/members` — Add member (admin only)
- `DELETE /api/projects/:id/members` — Remove member (admin only)
- `GET /api/projects/:id/tasks` — List project tasks
- `POST /api/projects/:id/tasks` — Create task (admin only)
- `GET /api/tasks/:id` — Get task
- `PUT /api/tasks/:id` — Update task (admin: full; member: status only)
- `DELETE /api/tasks/:id` — Delete task (admin only)
- `GET /api/dashboard/admin` — Admin dashboard stats
- `GET /api/dashboard/member` — Member dashboard stats

## Seed Data

- **Admin**: alice@taskflow.com / admin123
- **Members**: bob@taskflow.com, carol@taskflow.com, david@taskflow.com / member123

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
