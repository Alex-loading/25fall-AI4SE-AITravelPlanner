import { Route, Routes, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import CreatePlanPage from './pages/CreatePlan';
import PlanDetailPage from './pages/PlanDetail';
import BudgetPage from './pages/Budget';
import SettingsPage from './pages/Settings';
import HistoryPage from './pages/History';
import React, { useEffect } from 'react';
import { useAuthStore } from './stores/authStore';

function AuthGate({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((s) => s.initialize);
  const isLoading = useAuthStore((s) => s.isLoading);

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (isLoading) return null;
  return <>{children}</>;
}

function ProtectedRoute({ children }: { children: JSX.Element }) {
  const user = useAuthStore((s) => s.user);

  if (!user) return <Navigate to="/login" replace />;

  // 检查邮箱是否已确认
  if (!user.email_confirmed_at) {
    console.warn('用户邮箱未确认，重定向到登录页');
    // 清除未确认的用户状态
    useAuthStore.getState().signOut();
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <AuthGate>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={(
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="create" element={<CreatePlanPage />} />
          <Route path="itinerary/:id" element={<PlanDetailPage />} />
          <Route path="budget" element={<BudgetPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthGate>
  );
}

export default App;


