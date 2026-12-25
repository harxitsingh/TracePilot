import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Route guard for dashboard pages.
 *
 * - While checking the session (GET /api/auth/me), show a clean loading spinner.
 * - Allow access if the user has a real authenticated session OR is in Demo Mode.
 * - Otherwise redirect to /login and remember where they tried to go.
 */
export default function ProtectedRoute({ children }) {
  const { canAccessDashboard, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#09090B] text-[#A1A1AA]">
        <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6]" />
        <p className="text-sm">Verifying session...</p>
      </div>
    );
  }

  if (!canAccessDashboard) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
