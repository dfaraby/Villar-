import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const ProfileRedirect: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login?redirect=/profile" replace />;
  }

  if (user.role === 'OWNER') {
    return <Navigate to="/owner/settings" replace />;
  }

  return <Navigate to="/guest/profile" replace />;
};
