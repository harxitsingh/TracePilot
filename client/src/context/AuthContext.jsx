import React, { createContext, useContext, useState, useEffect } from 'react';
import { initialProjects } from '../data/mockData';
import {
  registerUser,
  loginUser,
  logoutUser,
  fetchCurrentUser,
  updateUserProfile,
  changeUserPassword,
} from '../services/api';

/**
 * AuthContext
 * -----------
 * Manages TWO completely separate workspace modes:
 *
 * 1. Real Authenticated User (user !== null, isDemo === false)
 *    - Verified with GET /api/auth/me using an HTTP-only JWT cookie.
 *    - Never stores JWT or passwords in localStorage.
 *    - Starts with an empty project list (real project APIs arrive in Phase 3).
 *
 * 2. Demo User (user === null, isDemo === true)
 *    - Uses only client-side mock data (ShopAPI sample project).
 *    - Never calls protected backend APIs or accesses real user data.
 *    - Non-sensitive flag `tracepilot_demo_mode` is saved in sessionStorage.
 */
const AuthContext = createContext(null);

const DEMO_FLAG_KEY = 'tracepilot_demo_mode';
const DEMO_PROJECTS_KEY = 'tracepilot_demo_projects_shopapi';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isDemo, setIsDemo] = useState(() => {
    try {
      return sessionStorage.getItem(DEMO_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  // Demo projects are stored separately and only used when isDemo === true
  const [demoProjects, setDemoProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(DEMO_PROJECTS_KEY);
      return saved ? JSON.parse(saved) : initialProjects;
    } catch {
      return initialProjects;
    }
  });

  const [selectedProjectId, setSelectedProjectId] = useState(
    () => (initialProjects[0] ? initialProjects[0].id : 'shopapi')
  );
  const [timeRange, setTimeRange] = useState('24h');
  const [globalSearch, setGlobalSearch] = useState('');

  // Persist demo projects locally only when exploring demo mode
  useEffect(() => {
    if (!isDemo) return;
    try {
      localStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(demoProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [demoProjects, isDemo]);

  // On initial app load, check if the browser already has a valid HTTP-only auth cookie.
  // Demo users do NOT call protected backend endpoints.
  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      if (isDemo) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      try {
        const data = await fetchCurrentUser();
        if (!cancelled && data?.user) {
          setUser(data.user);
        }
      } catch {
        // 401 or offline backend simply means no active real session
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      cancelled = true;
    };
  }, [isDemo]);

  // Real users start with an empty workspace (no fake ShopAPI stats shown as real)
  const projects = isDemo ? demoProjects : [];
  const activeProject = isDemo
    ? demoProjects.find((p) => p.id === selectedProjectId) || demoProjects[0] || null
    : null;

  const isAuthenticated = Boolean(user);
  const canAccessDashboard = isAuthenticated || isDemo;

  // Real registration via Express + MongoDB
  async function register({ name, email, password }) {
    try {
      sessionStorage.removeItem(DEMO_FLAG_KEY);
    } catch {
      // Ignore storage errors
    }
    const data = await registerUser({ name, email, password });
    setIsDemo(false);
    setUser(data.user);
    return data;
  }

  // Real login via Express + MongoDB
  async function login({ email, password, remember = true }) {
    try {
      sessionStorage.removeItem(DEMO_FLAG_KEY);
    } catch {
      // Ignore storage errors
    }
    const data = await loginUser({ email, password, remember });
    setIsDemo(false);
    setUser(data.user);
    return data;
  }

  // Enter isolated Demo Mode (never calls backend auth APIs)
  function loginAsDemo() {
    setUser(null);
    setIsDemo(true);
    setAuthLoading(false);
    try {
      sessionStorage.setItem(DEMO_FLAG_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    if (demoProjects.length > 0) {
      setSelectedProjectId(demoProjects[0].id);
    }
  }

  // Exit Demo Mode or log out from the real backend session
  async function logout() {
    if (isDemo) {
      setIsDemo(false);
      setUser(null);
      try {
        sessionStorage.removeItem(DEMO_FLAG_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }

  // Update real user's name on the backend
  async function updateProfile({ name }) {
    if (isDemo) {
      throw new Error('Profile updates are disabled in Demo Mode.');
    }
    const data = await updateUserProfile({ name });
    setUser(data.user);
    return data;
  }

  // Change real user's password (backend invalidates previous sessions and clears cookie)
  async function changePassword({ currentPassword, newPassword }) {
    if (isDemo) {
      throw new Error('Password changes are disabled in Demo Mode.');
    }
    const data = await changeUserPassword({ currentPassword, newPassword });
    setUser(null);
    return data;
  }

  // Demo-only project helpers (real project CRUD arrives in Phase 3)
  function addProject(project) {
    if (!isDemo) return null;
    const newProject = {
      ...project,
      id: `proj_${Date.now()}`,
      status: 'healthy',
      requests24h: 0,
      avgLatency: 0,
      errorRate: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDemoProjects((prev) => [...prev, newProject]);
    return newProject;
  }

  function updateProject(id, updates) {
    if (!isDemo) return;
    setDemoProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }

  function deleteProject(id) {
    if (!isDemo) return;
    setDemoProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (selectedProjectId === id && next.length > 0) {
        setSelectedProjectId(next[0].id);
      }
      return next;
    });
  }

  const value = {
    user,
    isDemo,
    authLoading,
    isAuthenticated,
    canAccessDashboard,
    login,
    loginAsDemo,
    register,
    logout,
    updateProfile,
    changePassword,
    projects,
    activeProject,
    selectedProjectId,
    setSelectedProjectId,
    addProject,
    updateProject,
    deleteProject,
    timeRange,
    setTimeRange,
    globalSearch,
    setGlobalSearch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
