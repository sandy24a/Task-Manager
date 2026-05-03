import { Router } from "express";
import { db, projectsTable, tasksTable, usersTable, projectMembersTable } from "@workspace/db";
import { eq, lt, sql, and } from "drizzle-orm";
import { requireAuth, requireAdmin, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/admin", requireAdmin, async (_req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const [[totalProjects], [totalTasks], [overdueTasks], [totalUsers]] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(projectsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(tasksTable),
    db.select({ count: sql<number>`count(*)::int` }).from(tasksTable)
      .where(and(
        sql`${tasksTable.dueDate} < ${today}`,
        sql`${tasksTable.status} != 'done'`,
      )),
    db.select({ count: sql<number>`count(*)::int` }).from(usersTable),
  ]);

  const tasksByStatusRows = await db
    .select({ status: tasksTable.status, count: sql<number>`count(*)::int` })
    .from(tasksTable)
    .groupBy(tasksTable.status);

  const tasksByStatus = { todo: 0, in_progress: 0, done: 0 };
  for (const row of tasksByStatusRows) {
    tasksByStatus[row.status as keyof typeof tasksByStatus] = row.count;
  }

  const recentProjects = await db
    .select({
      id: projectsTable.id,
      name: projectsTable.name,
      description: projectsTable.description,
      createdBy: projectsTable.createdBy,
      createdAt: projectsTable.createdAt,
      memberCount: sql<number>`0`,
      taskCount: sql<number>`0`,
    })
    .from(projectsTable)
    .orderBy(sql`${projectsTable.createdAt} desc`)
    .limit(5);

  const recentTasks = await db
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
      project: null,
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.assignedTo, usersTable.id))
    .orderBy(sql`${tasksTable.createdAt} desc`)
    .limit(10);

  res.json({
    totalProjects: totalProjects.count,
    totalTasks: totalTasks.count,
    overdueTasks: overdueTasks.count,
    totalUsers: totalUsers.count,
    tasksByStatus,
    recentProjects,
    recentTasks,
  });
});

router.get("/member", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.user!.userId;
  const today = new Date().toISOString().split("T")[0];

  const [[assignedTasks], [completedTasks], [overdueTasks]] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(tasksTable).where(eq(tasksTable.assignedTo, userId)),
    db.select({ count: sql<number>`count(*)::int` }).from(tasksTable)
      .where(and(eq(tasksTable.assignedTo, userId), eq(tasksTable.status, "done"))),
    db.select({ count: sql<number>`count(*)::int` }).from(tasksTable)
      .where(and(
        eq(tasksTable.assignedTo, userId),
        sql`${tasksTable.dueDate} < ${today}`,
        sql`${tasksTable.status} != 'done'`,
      )),
  ]);

  const pendingTasks = (assignedTasks.count ?? 0) - (completedTasks.count ?? 0);

  const tasksByStatusRows = await db
    .select({ status: tasksTable.status, count: sql<number>`count(*)::int` })
    .from(tasksTable)
    .where(eq(tasksTable.assignedTo, userId))
    .groupBy(tasksTable.status);

  const tasksByStatus = { todo: 0, in_progress: 0, done: 0 };
  for (const row of tasksByStatusRows) {
    tasksByStatus[row.status as keyof typeof tasksByStatus] = row.count;
  }

  const myTasks = await db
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
      assignee: null,
      project: {
        id: projectsTable.id,
        name: projectsTable.name,
      },
    })
    .from(tasksTable)
    .leftJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .where(eq(tasksTable.assignedTo, userId))
    .orderBy(sql`${tasksTable.createdAt} desc`)
    .limit(20);

  const myProjects = await db
    .select({
      id: projectsTable.id,
      name: projectsTable.name,
      description: projectsTable.description,
      createdBy: projectsTable.createdBy,
      createdAt: projectsTable.createdAt,
      memberCount: sql<number>`0`,
      taskCount: sql<number>`0`,
    })
    .from(projectMembersTable)
    .innerJoin(projectsTable, eq(projectMembersTable.projectId, projectsTable.id))
    .where(eq(projectMembersTable.userId, userId));

  res.json({
    assignedTasks: assignedTasks.count,
    completedTasks: completedTasks.count,
    pendingTasks,
    overdueTasks: overdueTasks.count,
    tasksByStatus,
    myTasks,
    myProjects,
  });
});

export default router;
