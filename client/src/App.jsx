import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Login from './pages/Login';
import Layout from './components/Layout/Layout';
import EmployeeDashboard from './pages/employee/Dashboard';
import GoalSheet from './pages/employee/GoalSheet';
import QuarterlyUpdate from './pages/employee/QuarterlyUpdate';
import ManagerDashboard from './pages/manager/Dashboard';
import TeamGoals from './pages/manager/TeamGoals';
import CheckIns from './pages/manager/CheckIns';
import AdminDashboard from './pages/admin/Dashboard';
import CycleManagement from './pages/admin/CycleManagement';
import SharedGoals from './pages/admin/SharedGoals';
import AuditLog from './pages/admin/AuditLog';
import Reports from './pages/admin/Reports';
import Escalations from './pages/admin/Escalations';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex-center" style={{height:'100vh'}}>Loading...</div>;
  if (!user) return <Navigate to="/" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex-center" style={{height:'100vh'}}>Loading...</div>;

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={`/${user.role}/dashboard`} replace /> : <Login />} />
      
      <Route path="/employee" element={<ProtectedRoute roles={['employee']}><Layout /></ProtectedRoute>}>
        <Route path="dashboard" element={<EmployeeDashboard />} />
        <Route path="goals" element={<GoalSheet />} />
        <Route path="quarterly" element={<QuarterlyUpdate />} />
      </Route>

      <Route path="/manager" element={<ProtectedRoute roles={['manager']}><Layout /></ProtectedRoute>}>
        <Route path="dashboard" element={<ManagerDashboard />} />
        <Route path="team-goals" element={<TeamGoals />} />
        <Route path="checkins" element={<CheckIns />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Layout /></ProtectedRoute>}>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="cycles" element={<CycleManagement />} />
        <Route path="shared-goals" element={<SharedGoals />} />
        <Route path="audit" element={<AuditLog />} />
        <Route path="reports" element={<Reports />} />
        <Route path="escalations" element={<Escalations />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
