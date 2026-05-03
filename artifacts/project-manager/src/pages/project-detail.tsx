import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { 
  useGetProject, 
  useUpdateProject, 
  useDeleteProject,
  useAddProjectMember,
  useRemoveProjectMember,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getGetProjectQueryKey,
  useListUsers
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MoreHorizontal, Plus, Settings, UserPlus, X, Calendar as CalendarIcon, Clock, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";

export default function ProjectDetail({ id }: { id: string }) {
  const projectId = parseInt(id);
  const { data: project, isLoading } = useGetProject(projectId, { 
    query: { enabled: !!projectId, queryKey: getGetProjectQueryKey(projectId) } 
  });
  const { isAdmin, user: currentUser } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading || !project) {
    return <div className="p-8">Loading project...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">{project.description}</p>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2">
            <AddMemberDialog projectId={projectId} currentMembers={project.members} />
            <CreateTaskDialog projectId={projectId} members={project.members} />
            <ProjectSettingsMenu project={project} />
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {project.tasks.map((task) => (
                  <TaskCard key={task.id} task={task} members={project.members} isAdmin={isAdmin} currentUser={currentUser} />
                ))}
                {project.tasks.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground border rounded-lg border-dashed">
                    No tasks yet. {isAdmin && "Create one above."}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Members</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {project.members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{member.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium leading-none">{member.name}</div>
                        <div className="text-xs text-muted-foreground">{member.email}</div>
                      </div>
                    </div>
                    {isAdmin && (
                      <RemoveMemberButton projectId={projectId} userId={member.id} />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, members, isAdmin, currentUser }: any) {
  const queryClient = useQueryClient();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  
  const canEdit = isAdmin || task.assignedTo === currentUser?.id;
  
  const handleStatusChange = (status: any) => {
    updateTask.mutate({ 
      taskId: task.id, 
      data: { status } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(task.projectId) });
      }
    });
  };

  const handleDelete = () => {
    if(confirm("Are you sure?")) {
      deleteTask.mutate({ taskId: task.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(task.projectId) });
        }
      });
    }
  }

  const assignee = members.find((m: any) => m.id === task.assignedTo);

  return (
    <div className="flex flex-col gap-2 p-4 border rounded-lg bg-card">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-medium text-base leading-none">{task.title}</h4>
          {task.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{task.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {canEdit ? (
            <Select value={task.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-8 text-xs w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">Todo</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge variant={task.status === "done" ? "default" : task.status === "in_progress" ? "secondary" : "outline"}>
              {task.status.replace("_", " ")}
            </Badge>
          )}
          {isAdmin && (
            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
        <Badge variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "secondary" : "outline"} className="text-[10px] px-1.5 py-0">
          {task.priority}
        </Badge>
        {task.dueDate && (
          <div className="flex items-center gap-1">
            <CalendarIcon className="h-3 w-3" />
            {format(new Date(task.dueDate), "MMM d, yyyy")}
          </div>
        )}
        {assignee ? (
          <div className="flex items-center gap-1 ml-auto">
            <Avatar className="h-4 w-4">
              <AvatarFallback className="text-[8px]">{assignee.name.slice(0,2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span>{assignee.name}</span>
          </div>
        ) : (
          <div className="ml-auto text-muted-foreground italic">Unassigned</div>
        )}
      </div>
    </div>
  );
}

function ProjectSettingsMenu({ project }: { project: any }) {
  const queryClient = useQueryClient();
  const deleteProject = useDeleteProject();
  const [, setLocation] = useLocation();

  const handleDelete = () => {
    if (confirm("Delete this project? This cannot be undone.")) {
      deleteProject.mutate({ projectId: project.id }, {
        onSuccess: () => {
          setLocation("/projects");
        }
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer" onClick={handleDelete}>
          Delete Project
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RemoveMemberButton({ projectId, userId }: { projectId: number, userId: number }) {
  const queryClient = useQueryClient();
  const removeMember = useRemoveProjectMember();

  const handleRemove = () => {
    removeMember.mutate({ projectId, data: { userId } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      }
    });
  };

  return (
    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleRemove} title="Remove member">
      <X className="h-4 w-4" />
    </Button>
  );
}

function AddMemberDialog({ projectId, currentMembers }: { projectId: number, currentMembers: any[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: allUsers } = useListUsers();
  const addMember = useAddProjectMember();

  const currentMemberIds = currentMembers.map(m => m.id);
  const availableUsers = allUsers?.filter(u => !currentMemberIds.includes(u.id)) || [];

  const handleAdd = (userId: number) => {
    addMember.mutate({ projectId, data: { userId } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
        setOpen(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Team Member</DialogTitle>
          <DialogDescription>Select a user to add to this project.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 max-h-[300px] overflow-y-auto mt-4">
          {availableUsers.map(user => (
            <div key={user.id} className="flex items-center justify-between p-2 border rounded">
              <div>
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
              </div>
              <Button size="sm" onClick={() => handleAdd(user.id)} disabled={addMember.isPending}>Add</Button>
            </div>
          ))}
          {availableUsers.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-4">No available users to add.</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}


const taskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["todo", "in_progress", "done"]),
  assignedTo: z.string().optional(),
  dueDate: z.string().optional()
});

function CreateTaskDialog({ projectId, members }: { projectId: number, members: any[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const createTask = useCreateTask();

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "todo",
      assignedTo: "unassigned",
      dueDate: ""
    }
  });

  const onSubmit = (data: z.infer<typeof taskSchema>) => {
    createTask.mutate({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority,
        status: data.status,
        projectId,
        assignedTo: data.assignedTo && data.assignedTo !== "unassigned" ? parseInt(data.assignedTo) : undefined,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
        setOpen(false);
        form.reset();
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Create Task
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Task title..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Task details..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="todo">Todo</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="done">Done</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="assignedTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assignee</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {members.map(m => (
                        <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date (optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button type="submit" disabled={createTask.isPending}>Create Task</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}