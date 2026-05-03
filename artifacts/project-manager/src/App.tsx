import { useAuth } from "@/lib/auth";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";

// Pages
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Dashboard from "@/pages/dashboard";
import Projects from "@/pages/projects";
import ProjectDetail from "@/pages/project-detail";
import Tasks from "@/pages/tasks";
import Users from "@/pages/users";
import Settings from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  
  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      {/* Protected Routes */}
      <Route path="/dashboard">
        {() => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <Dashboard />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route path="/projects">
        {() => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <Projects />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route path="/projects/:id">
        {(params) => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <ProjectDetail id={params.id} />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route path="/tasks">
        {() => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <Tasks />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route path="/users">
        {() => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <Users />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route path="/settings">
        {() => (
          <ProtectedRoute component={() => (
            <AppLayout>
              <Settings />
            </AppLayout>
          )} />
        )}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;