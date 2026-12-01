import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Role } from '../../types';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children: React.ReactNode;
}

/**
 * Generic Protected Route Guard that strictly checks authentication and RBAC roles.
 * Direct URL access by unauthorized roles is instantly intercepted.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // 1. Unauthenticated users are redirected to /login with redirect parameter
  if (!isAuthenticated || !user) {
    const attemptedPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${attemptedPath}`} replace />;
  }

  // 2. Role restriction validation
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(user.role)) {
      const requiredParam = allowedRoles.join(',');
      const attemptedParam = encodeURIComponent(location.pathname);
      return (
        <Navigate
          to={`/unauthorized?required=${requiredParam}&current=${user.role}&attempted=${attemptedParam}`}
          replace
        />
      );
    }
  }

  return <>{children}</>;
};

/**
 * Strict Owner-only Route Guard
 * Guest or any non-owner role accessing /owner/* is rejected and redirected to /unauthorized.
 */
export const OwnerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <ProtectedRoute allowedRoles={['OWNER']}>{children}</ProtectedRoute>;
};

/**
 * Strict Guest-only Route Guard
 * Owner accessing /guest/* is rejected and redirected to /unauthorized.
 */
export const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <ProtectedRoute allowedRoles={['GUEST']}>{children}</ProtectedRoute>;
};

/**
 * General Authenticated Route Guard for common routes like /notifications or /profile
 */
export const AuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <ProtectedRoute>{children}</ProtectedRoute>;
};
