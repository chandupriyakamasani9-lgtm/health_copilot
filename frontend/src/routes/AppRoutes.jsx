import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import Loader from '../components/common/Loader';

// Lazy-loaded routes for faster initial load & smaller bundles
const Landing = lazy(() => import('../pages/Landing'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/ResetPassword'));

const Dashboard = lazy(() => import('../pages/Dashboard'));
const Documents = lazy(() => import('../pages/Documents'));
const DocumentDetails = lazy(() => import('../pages/DocumentDetails'));
const Assistant = lazy(() => import('../pages/Assistant'));
const Medications = lazy(() => import('../pages/Medications'));
const Appointments = lazy(() => import('../pages/Appointments'));
const TimelinePage = lazy(() => import('../pages/Timeline'));
const HealthTrends = lazy(() => import('../pages/HealthTrends'));
const Profile = lazy(() => import('../pages/Profile'));
const VisitSummary = lazy(() => import('../pages/VisitSummary'));

const RouteFallback = () => (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <Loader message="Loading..." />
  </div>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Authenticated Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <Documents />
            </ProtectedRoute>
          }
        />
        <Route path="/abha" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/documents/:id"
          element={
            <ProtectedRoute>
              <DocumentDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assistant"
          element={
            <ProtectedRoute>
              <Assistant />
            </ProtectedRoute>
          }
        />
        <Route
          path="/medications"
          element={
            <ProtectedRoute>
              <Medications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/appointments"
          element={
            <ProtectedRoute>
              <Appointments />
            </ProtectedRoute>
          }
        />
        <Route path="/consultations" element={<Navigate to="/appointments" replace />} />
        <Route
          path="/timeline"
          element={
            <ProtectedRoute>
              <TimelinePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/trends"
          element={
            <ProtectedRoute>
              <HealthTrends />
            </ProtectedRoute>
          }
        />
        <Route
          path="/visit-summary"
          element={
            <ProtectedRoute>
              <VisitSummary />
            </ProtectedRoute>
          }
        />
        <Route path="/wellness" element={<Navigate to="/dashboard" replace />} />
        <Route path="/agent" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route path="/settings" element={<Navigate to="/profile" replace />} />

        {/* Catch-all Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
