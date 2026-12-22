import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

import Overview from './pages/Overview';
import LiveRequests from './pages/LiveRequests';
import Endpoints from './pages/Endpoints';
import Errors from './pages/Errors';
import Performance from './pages/Performance';
import Database from './pages/Database';
import ServerHealth from './pages/ServerHealth';
import Deployments from './pages/Deployments';
import Alerts from './pages/Alerts';
import Projects from './pages/Projects';
import ApiKeys from './pages/ApiKeys';
import Settings from './pages/Settings';
import Documentation from './pages/Documentation';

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
              <Sidebar />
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
    </>
  );
}
