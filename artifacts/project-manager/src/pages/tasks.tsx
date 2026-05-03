import { useAuth } from "@/lib/auth";
import { useGetAdminDashboard, useGetMemberDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

export default function Tasks() {
  const { isAdmin } = useAuth();
  const adminData = useGetAdminDashboard({ query: { enabled: isAdmin } });
  const memberData = useGetMemberDashboard({ query: { enabled: !isAdmin } });

  const tasks = isAdmin ? adminData.data?.recentTasks : memberData.data?.myTasks;
  const isLoading = isAdmin ? adminData.isLoading : memberData.isLoading;

  if (isLoading) {
    return <div className="p-8">Loading tasks...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <p className="text-muted-foreground">View and filter tasks across projects.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {tasks?.map((task) => (
              <div key={task.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                <div className="space-y-1">
                  <div className="font-medium">{task.title}</div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Link href={`/projects/${task.projectId}`} className="hover:underline">
                      {task.project?.name || "Unknown project"}
                    </Link>
                    {task.dueDate && (
                      <div className="flex items-center gap-1">
                        <CalendarIcon className="h-3 w-3" />
                        {format(new Date(task.dueDate), "MMM d, yyyy")}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "secondary" : "outline"}>
                    {task.priority}
                  </Badge>
                  <Badge variant={task.status === "done" ? "default" : task.status === "in_progress" ? "secondary" : "outline"}>
                    {task.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            ))}
            {tasks?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">
                No tasks found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}