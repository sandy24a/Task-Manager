import { useAuth } from "@/lib/auth";
import { useListUsers, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Redirect } from "wouter";

export default function Users() {
  const { isAdmin } = useAuth();
  const { data: users, isLoading } = useListUsers({ query: { enabled: isAdmin } });
  const updateUser = useUpdateUser();
  const queryClient = useQueryClient();

  if (!isAdmin) {
    return <Redirect to="/dashboard" />;
  }

  if (isLoading) {
    return <div className="p-8">Loading users...</div>;
  }

  const handleRoleChange = (userId: number, role: "admin" | "member") => {
    updateUser.mutate({
      userId,
      data: { role }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Team Management</h1>
        <p className="text-muted-foreground">Manage workspace users and roles.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>A list of all users in your workspace.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {users?.map((user) => (
              <div key={user.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium">{user.name}</div>
                    <div className="text-sm text-muted-foreground">{user.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-sm text-muted-foreground hidden md:block">
                    Joined {format(new Date(user.createdAt), "MMM d, yyyy")}
                  </div>
                  <Select 
                    value={user.role} 
                    onValueChange={(val: any) => handleRoleChange(user.id, val)}
                  >
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="member">Member</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}