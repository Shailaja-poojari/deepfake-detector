import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Sidebar, MobileHeader } from "@/components/layout-sidebar";

// Pages
import Dashboard from "@/pages/dashboard";
import AuthPage from "@/pages/auth";
import UploadPage from "@/pages/upload";
import WebcamPage from "@/pages/webcam";
import HistoryPage from "@/pages/history";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) return null;

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return <Component />;
}

function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  // If no user, just render children (likely login page)
  if (!user) return <>{children}</>;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <MobileHeader />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <Route path="/">
          <ProtectedRoute component={Dashboard} />
        </Route>
        <Route path="/upload">
          <ProtectedRoute component={UploadPage} />
        </Route>
        <Route path="/webcam">
          <ProtectedRoute component={WebcamPage} />
        </Route>
        <Route path="/history">
          <ProtectedRoute component={HistoryPage} />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
