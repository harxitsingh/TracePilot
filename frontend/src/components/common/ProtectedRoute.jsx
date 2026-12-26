import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Route guard for dashboard pages.
 */
export default function ProtectedRoute({ children }) {
  const { canAccessDashboard, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg text-text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-primary-text" />
        <p className="text-sm">Verifying session...</p>
      </div>
    );
  }

  if (!canAccessDashboard) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
