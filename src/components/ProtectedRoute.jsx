import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle } from 'lucide-react';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser, isAuthenticated, getDashboardPathForRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !currentUser) {
    // Redirect to login page preserving attempted destination
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If specific roles are required and user does not have permission
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const fallbackPath = getDashboardPathForRole(currentUser.role);
    return (
      <Navigate
        to={fallbackPath}
        state={{
          accessDenied: true,
          attemptedPath: location.pathname,
          userRole: currentUser.role
        }}
        replace
      />
    );
  }

  return children;
}
