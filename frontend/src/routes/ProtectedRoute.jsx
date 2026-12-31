import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SplashLoader } from '../components/common/SplashLoader';
import { roleDashboardPath } from '../utils/formatters';

export function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <SplashLoader message="Verifying your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to={roleDashboardPath(user.role)} replace />;
  return <Outlet />;
}
