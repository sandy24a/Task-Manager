import { Router } from "express";
import { db, projectsTable, projectMembersTable, usersTable, tasksTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import {
  CreateProjectBody,
  GetProjectParams,
  UpdateProjectParams,
  UpdateProjectBody,
  DeleteProjectParams,
  AddProjectMemberParams,
  AddProjectMemberBody,
  RemoveProjectMemberParams,
  RemoveProjectMemberBody,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const user = req.user!;

  const memberCount = db.$with("member_count").as(
    db.select({
      projectId: projectMembersTable.projectId,
      count: sql<number>`count(*)::int`.as("count"),
    }).from(projectMembersTable).groupBy(projectMembersTable.projectId)
  );
  const taskCount = db.$with("task_count").as(
    db.select({
      projectId: tasksTable.projectId,
      count: sql<number>`count(*)::int`.as("count"),
    }).from(tasksTable).groupBy(tasksTable.projectId)
  );

  if (user.role === "admin") {
    const projects = await db
      .with(memberCount, taskCount)
      .select({
        id: projectsTable.id,
        name: projectsTable.name,
        description: projectsTable.description,
        createdBy: projectsTable.createdBy,
        createdAt: projectsTable.createdAt,
        memberCount: sql<number>`coalesce(${memberCount.count}, 0)`,
        taskCount: sql<number>`coalesce(${taskCount.count}, 0)`,
      })
      .from(projectsTable)
      .leftJoin(memberCount, eq(projectsTable.id, memberCount.projectId))
      .leftJoin(taskCount, eq(projectsTable.id, taskCount.projectId))
      .orderBy(projectsTable.createdAt);
    res.json(projects);
  } else {
    const memberProjects = await db
      .with(memberCount, taskCount)
      .select({
        id: projectsTable.id,
        name: projectsTable.name,
        description: projectsTable.description,
        createdBy: projectsTable.createdBy,
        createdAt: projectsTable.createdAt,
        memberCount: sql<number>`coalesce(${memberCount.count}, 0)`,
        taskCount: sql<number>`coalesce(${taskCount.count}, 0)`,
      })
      .from(projectMembersTable)
      .innerJoin(projectsTable, eq(projectMembersTable.projectId, projectsTable.id))
      .leftJoin(memberCount, eq(projectsTable.id, memberCount.projectId))
      .leftJoin(taskCount, eq(projectsTable.id, taskCount.projectId))
      .where(eq(projectMembersTable.userId, user.userId))
      .orderBy(projectsTable.createdAt);
    res.json(memberProjects);
  }
});

router.post("/", requireAdmin, async (req: AuthRequest, res) => {
  const body = CreateProjectBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }
  const [project] = await db.insert(projectsTable).values({
    name: body.data.name,
    description: body.data.description ?? null,
    createdBy: req.user!.userId,
  }).returning();

  res.status(201).json({ ...project, memberCount: 0, taskCount: 0 });
});

router.get("/:projectId", requireAuth, async (req: AuthRequest, res) => {
  const params = GetProjectParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, params.data.projectId)).limit(1);
  if (!project) {
    res.status(404).json({ error: "Not Found", message: "Project not found" });
    return;
  }

  const members = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    })
    .from(projectMembersTable)
    .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
    .where(eq(projectMembersTable.projectId, params.data.projectId));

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
    })
    .from(tasksTable)
    .where(eq(tasksTable.projectId, params.data.projectId));

  res.json({ ...project, members, tasks });
});

router.put("/:projectId", requireAdmin, async (req: AuthRequest, res) => {
  const params = UpdateProjectParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const body = UpdateProjectBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }

  const updates: Partial<{ name: string; description: string }> = {};
  if (body.data.name !== undefined) updates.name = body.data.name;
  if (body.data.description !== undefined) updates.description = body.data.description;

  const [project] = await db.update(projectsTable)
    .set(updates)
    .where(eq(projectsTable.id, params.data.projectId))
    .returning();

  if (!project) {
    res.status(404).json({ error: "Not Found", message: "Project not found" });
    return;
  }

  const [memberCount] = await db.select({ count: sql<number>`count(*)::int` })
    .from(projectMembersTable).where(eq(projectMembersTable.projectId, project.id));
  const [taskCount] = await db.select({ count: sql<number>`count(*)::int` })
    .from(tasksTable).where(eq(tasksTable.projectId, project.id));

  res.json({ ...project, memberCount: memberCount?.count ?? 0, taskCount: taskCount?.count ?? 0 });
});

router.delete("/:projectId", requireAdmin, async (req: AuthRequest, res) => {
  const params = DeleteProjectParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  await db.delete(projectsTable).where(eq(projectsTable.id, params.data.projectId));
  res.status(204).send();
});

router.post("/:projectId/members", requireAdmin, async (req: AuthRequest, res) => {
  const params = AddProjectMemberParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const body = AddProjectMemberBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }

  const [user] = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    email: usersTable.email,
    role: usersTable.role,
    createdAt: usersTable.createdAt,
  }).from(usersTable).where(eq(usersTable.id, body.data.userId)).limit(1);

  if (!user) {
    res.status(404).json({ error: "Not Found", message: "User not found" });
    return;
  }

  const [member] = await db.insert(projectMembersTable).values({
    projectId: params.data.projectId,
    userId: body.data.userId,
  }).onConflictDoNothing().returning();

  res.status(201).json({ id: member?.id ?? 0, projectId: params.data.projectId, userId: body.data.userId, user });
});

router.delete("/:projectId/members", requireAdmin, async (req: AuthRequest, res) => {
  const params = RemoveProjectMemberParams.safeParse({ projectId: req.params.projectId });
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const body = RemoveProjectMemberBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Validation error", message: body.error.message });
    return;
  }

  await db.delete(projectMembersTable)
    .where(and(
      eq(projectMembersTable.projectId, params.data.projectId),
      eq(projectMembersTable.userId, body.data.userId),
    ));

  res.status(204).send();
});

export default router;
