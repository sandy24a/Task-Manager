import { Router } from "express";
import { db, tasksTable, usersTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListProjectTasksParams,
  CreateTaskParams,
  CreateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/projects/:projectId/tasks", requireAuth, async (req: AuthRequest, res) => {
  const params = ListProjectTasksParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const tasks = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      dueDate: tasksTable.dueDate,
      projectId: tasksTable.projectId,
      assignedTo: tasksTable.assignedTo,
      createdBy: tasksTable.createdBy,
      createdAt: tasksTable.createdAt,
      assignee: {
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        role: usersTable.role,
        createdAt: usersTable.createdAt,
      },
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.assignedTo, usersTable.id))
    .where(eq(tasksTable.projectId, params.data.projectId));

  res.json(tasks);
});

router.post("/projects/:projectId/tasks", requireAdmin, async (req: AuthRequest, res) => {
  const params = CreateTaskParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const body = CreateTaskBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }

  const [task] = await db.insert(tasksTable).values({
    title: body.data.title,
    description: body.data.description ?? null,
    status: (body.data.status as "todo" | "in_progress" | "done") ?? "todo",
    priority: (body.data.priority as "low" | "medium" | "high") ?? "medium",
    dueDate: body.data.dueDate ?? null,
    projectId: params.data.projectId,
    assignedTo: body.data.assignedTo ?? null,
    createdBy: req.user!.userId,
  }).returning();

  let assignee = null;
  if (task.assignedTo) {
    const [u] = await db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    }).from(usersTable).where(eq(usersTable.id, task.assignedTo)).limit(1);
    assignee = u ?? null;
  }

  res.status(201).json({ ...task, assignee, project: null });
});

router.get("/tasks/:taskId", requireAuth, async (req: AuthRequest, res) => {
  const params = GetTaskParams.safeParse({ taskId: req.params.taskId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const [task] = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      dueDate: tasksTable.dueDate,
      projectId: tasksTable.projectId,
      assignedTo: tasksTable.assignedTo,
      createdBy: tasksTable.createdBy,
      createdAt: tasksTable.createdAt,
      assignee: {
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        role: usersTable.role,
        createdAt: usersTable.createdAt,
      },
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.assignedTo, usersTable.id))
    .where(eq(tasksTable.id, params.data.taskId))
    .limit(1);

  if (!task) {
    res.status(404).json({ error: "Not Found", message: "Task not found" });
    return;
  }
  res.json(task);
});

router.put("/tasks/:taskId", requireAuth, async (req: AuthRequest, res) => {
  const params = UpdateTaskParams.safeParse({ taskId: req.params.taskId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const body = UpdateTaskBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }

  const [existing] = await db.select().from(tasksTable).where(eq(tasksTable.id, params.data.taskId)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Not Found", message: "Task not found" });
    return;
  }

  const user = req.user!;
  const updates: Partial<typeof tasksTable.$inferInsert> = {};

  if (user.role === "admin") {
    if (body.data.title !== undefined) updates.title = body.data.title;
    if (body.data.description !== undefined) updates.description = body.data.description;
    if (body.data.priority !== undefined) updates.priority = body.data.priority as "low" | "medium" | "high";
    if (body.data.dueDate !== undefined) updates.dueDate = body.data.dueDate;
    if (body.data.assignedTo !== undefined) updates.assignedTo = body.data.assignedTo;
  }
  if (body.data.status !== undefined) updates.status = body.data.status as "todo" | "in_progress" | "done";

  const [task] = await db.update(tasksTable).set(updates).where(eq(tasksTable.id, params.data.taskId)).returning();

  let assignee = null;
  if (task.assignedTo) {
    const [u] = await db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    }).from(usersTable).where(eq(usersTable.id, task.assignedTo)).limit(1);
    assignee = u ?? null;
  }

  const [project] = await db.select({
    id: projectsTable.id,
    name: projectsTable.name,
  }).from(projectsTable).where(eq(projectsTable.id, task.projectId)).limit(1);

  res.json({ ...task, assignee, project: project ?? null });
});

router.delete("/tasks/:taskId", requireAdmin, async (req: AuthRequest, res) => {
  const params = DeleteTaskParams.safeParse({ taskId: req.params.taskId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  await db.delete(tasksTable).where(eq(tasksTable.id, params.data.taskId));
  res.status(204).send();
});

export default router;
