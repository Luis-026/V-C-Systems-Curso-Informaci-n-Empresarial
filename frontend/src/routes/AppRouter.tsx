import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { RoleName } from '../types';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { LoginPage } from '../pages/auth/LoginPage';
import { MyTicketsPage } from '../pages/client/MyTicketsPage';
import { NewTicketPage } from '../pages/client/NewTicketPage';
import { AssignedTicketsPage } from '../pages/technician/AssignedTicketsPage';
import { TicketDetailPage } from '../pages/TicketDetailPage';
import { SupervisorDashboardPage } from '../pages/supervisor/SupervisorDashboardPage';
import { SupervisorTicketsPage } from '../pages/supervisor/SupervisorTicketsPage';
import { SupervisorUsersPage } from '../pages/supervisor/SupervisorUsersPage';
import { SupervisorCategoriesPage } from '../pages/supervisor/SupervisorCategoriesPage';
import { SupervisorSlasPage } from '../pages/supervisor/SupervisorSlasPage';
import { SupervisorNotificationsPage } from '../pages/supervisor/SupervisorNotificationsPage';

function getHomePath(role: RoleName): string {
  if (role === 'CLIENT') return '/client/tickets';
  if (role === 'TECHNICIAN') return '/technician/tickets';
  return '/supervisor/dashboard';
}

const ProtectedRoute: React.FC<{ allowedRoles?: RoleName[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner message="Verificando sesión..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomePath(user.role)} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<RootRedirect />} />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          {/* Cliente */}
          <Route
            path="/client/tickets"
            element={
              <ProtectedRoute allowedRoles={['CLIENT']}>
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/new-ticket"
            element={
              <ProtectedRoute allowedRoles={['CLIENT']}>
                <NewTicketPage />
              </ProtectedRoute>
            }
          />

          {/* Técnico */}
          <Route
            path="/technician/tickets"
            element={
              <ProtectedRoute allowedRoles={['TECHNICIAN']}>
                <AssignedTicketsPage />
              </ProtectedRoute>
            }
          />

          {/* Supervisor */}
          <Route
            path="/supervisor/dashboard"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supervisor/tickets"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supervisor/users"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supervisor/categories"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorCategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supervisor/slas"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorSlasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supervisor/notifications"
            element={
              <ProtectedRoute allowedRoles={['SUPERVISOR']}>
                <SupervisorNotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Detalle compartido (validado por rol en backend) */}
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};
