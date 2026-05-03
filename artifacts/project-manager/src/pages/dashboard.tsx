import { useAuth } from "@/lib/auth";
import { useGetAdminDashboard, useGetMemberDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Hexagon, FolderKanban, CheckSquare, AlertCircle, Users, Activity, Clock } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { isAdmin } = useAuth();

  return isAdmin ? <AdminDashboard /> : <MemberDashboard />;
}

function AdminDashboard() {
  const { data, isLoading } = useGetAdminDashboard();

  if (isLoading || !data) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of all workspace activity.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalProjects}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{data.overdueTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalUsers}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>Recently created projects across the workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentProjects.map((project) => (
                <div key={project.id} className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Link href={`/projects/${project.id}`} className="font-medium hover:underline">
                      {project.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      Created {format(new Date(project.createdAt), "MMM d, yyyy")}
                    </div>
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{project.memberCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CheckSquare className="h-4 w-4" />
                      <span>{project.taskCount}</span>
                    </div>
                  </div>
                </div>
              ))}
              {data.recentProjects.length === 0 && (
                <div className="text-sm text-muted-foreground py-4">No recent projects.</div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Recent Tasks</CardTitle>
            <CardDescription>Latest tasks added.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentTasks.map((task) => (
                <div key={task.id} className="flex items-start justify-between space-x-2">
                  <div className="space-y-1 truncate">
                    <Link href={`/projects/${task.projectId}`} className="font-medium text-sm hover:underline truncate block">
                      {task.title}
                    </Link>
                    <div className="text-xs text-muted-foreground truncate">
                      in {task.project?.name || "Unknown project"}
                    </div>
                  </div>
                  <Badge variant={task.status === "done" ? "default" : task.status === "in_progress" ? "secondary" : "outline"}>
                    {task.status.replace("_", " ")}
                  </Badge>
                </div>
              ))}
              {data.recentTasks.length === 0 && (
                <div className="text-sm text-muted-foreground py-4">No recent tasks.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MemberDashboard() {
  const { data, isLoading } = useGetMemberDashboard();

  if (isLoading || !data) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Workspace</h1>
        <p className="text-muted-foreground">Your tasks and projects.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned Tasks</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.assignedTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Tasks</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.pendingTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <Clock className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{data.overdueTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckSquare className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.completedTasks}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <CardDescription>Tasks assigned to you.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.myTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Link href={`/projects/${task.projectId}`} className="font-medium text-sm hover:underline">
                      {task.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      in {task.project?.name || "Unknown project"}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                     <Badge variant={
                      task.priority === "high" ? "destructive" : 
                      task.priority === "medium" ? "secondary" : "outline"
                    }>
                      {task.priority}
                    </Badge>
                    <Badge variant={task.status === "done" ? "default" : task.status === "in_progress" ? "secondary" : "outline"}>
                      {task.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
              ))}
              {data.myTasks.length === 0 && (
                <div className="text-sm text-muted-foreground py-4">You have no assigned tasks.</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>My Projects</CardTitle>
            <CardDescription>Projects you are a member of.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.myProjects.map((project) => (
                <div key={project.id} className="flex items-center justify-between">
                  <Link href={`/projects/${project.id}`} className="font-medium text-sm hover:underline">
                    {project.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {project.taskCount} tasks
                  </div>
                </div>
              ))}
              {data.myProjects.length === 0 && (
                <div className="text-sm text-muted-foreground py-4">You are not a member of any projects.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}