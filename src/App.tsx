import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useSearchParams, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Topic from "./pages/Topic";
import Profile from "./pages/Profile";
import PhishingGame from "./pages/PhishingGame";
import NotFound from "./pages/NotFound";
import VerifyEmail from "./pages/VerifyEmail";
import { isAuthenticatedSync } from "./utils/authStorage";

const queryClient = new QueryClient();

// Use the sync version from authStorage with debugging
const isAuthenticated = (): boolean => {
  const auth = isAuthenticatedSync();
  if (import.meta.env.DEV) {
    console.log('🔐 App.tsx auth check:', auth);
    console.log('📦 Session storage:', sessionStorage.getItem('currentUser'));
  }
  return auth;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const auth = isAuthenticated();
  if (import.meta.env.DEV) {
    console.log('🛡️ ProtectedRoute check:', auth ? '✅ Authenticated' : '❌ Not authenticated');
  }
  return auth ? <>{children}</> : <Navigate to="/login" replace />;
};

const DashboardWrapper = () => {
  const [searchParams] = useSearchParams();
  const grade = parseInt(searchParams.get("grade") || "8");
  if (import.meta.env.DEV) {
    console.log('🏠 DashboardWrapper rendering with grade:', grade);
  }
  return <Dashboard grade={grade} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
          <Route path="/login" element={isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Login />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardWrapper /></ProtectedRoute>} />
          <Route path="/topic/:topicId" element={<ProtectedRoute><Topic /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/game" element={<ProtectedRoute><PhishingGame /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;