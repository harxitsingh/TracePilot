import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import Navbar from './components/navigation/Navbar';
import Footer from './components/navigation/Footer';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { useAuth } from './context/AuthContext';

// Keep landing page eager for fast initial paint; lazy-load dashboard & secondary routes
import Home from './pages/public/Home';
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

const Overview = lazy(() => import('./pages/dashboard/Overview'));
const LiveRequests = lazy(() => import('./pages/dashboard/LiveRequests'));
const Endpoints = lazy(() => import('./pages/dashboard/Endpoints'));
const Errors = lazy(() => import('./pages/dashboard/Errors'));
const Performance = lazy(() => import('./pages/dashboard/Performance'));
const Database = lazy(() => import('./pages/dashboard/Database'));
const ServerHealth = lazy(() => import('./pages/dashboard/ServerHealth'));
const Deployments = lazy(() => import('./pages/dashboard/Deployments'));
const Alerts = lazy(() => import('./pages/dashboard/Alerts'));
const Projects = lazy(() => import('./pages/dashboard/Projects'));
const ApiKeys = lazy(() => import('./pages/dashboard/ApiKeys'));
const Settings = lazy(() => import('./pages/dashboard/Settings'));
const Documentation = lazy(() => import('./pages/public/Documentation'));

// Clean fallback loader shown briefly while a lazy route chunk downloads
function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-[#A1A1AA]"
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6]" />
      <span className="text-sm">Loading view...</span>
    </div>
  );
}

// Scroll to the top whenever the route changes
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Public documentation shell (reuses Landing Navbar & Footer)
function PublicDocsPage() {
  return (
    <div className="min-h-screen bg-[#09090B]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Documentation />
      </main>
      <Footer />
    </div>
  );
}

// Enters isolated Demo Mode and redirects to the dashboard
function DemoEntry() {
  const { loginAsDemo } = useAuth();
  useEffect(() => {
    loginAsDemo();
  }, []);
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public marketing & docs routes */}
          <Route path="/" element={<Home />} />
          <Route path="/docs" element={<PublicDocsPage />} />
          <Route path="/demo" element={<DemoEntry />} />

          {/* Authentication routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected dashboard routes (real user OR explicit demo mode) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Overview />} />
            <Route path="live-requests" element={<LiveRequests />} />
            <Route path="endpoints" element={<Endpoints />} />
            <Route path="errors" element={<Errors />} />
            <Route path="performance" element={<Performance />} />
            <Route path="database" element={<Database />} />
            <Route path="server-health" element={<ServerHealth />} />
            <Route path="deployments" element={<Deployments />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="projects" element={<Projects />} />
            <Route path="api-keys" element={<ApiKeys />} />
            <Route path="settings" element={<Settings />} />
            <Route path="docs" element={<Documentation />} />
          </Route>

          {/* Fallback for unknown routes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
