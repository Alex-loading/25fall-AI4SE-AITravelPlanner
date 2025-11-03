import { Route, Routes, Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import LoginPage from '@/pages/Login';
import DashboardPage from '@/pages/Dashboard';
import CreatePlanPage from '@/pages/CreatePlan';
import PlanDetailPage from '@/pages/PlanDetail';
import BudgetPage from '@/pages/Budget';
import SettingsPage from '@/pages/Settings';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="create" element={<CreatePlanPage />} />
        <Route path="itinerary/:id" element={<PlanDetailPage />} />
        <Route path="budget" element={<BudgetPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;


