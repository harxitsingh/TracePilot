import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initialProjects } from '../data/mockData';
import {
  registerUser,
  loginUser,
  logoutUser,
  fetchCurrentUser,
  updateUserProfile,
  changeUserPassword,
  fetchProjects,
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
  getApiErrorMessage,
} from '../services/api';
import { disconnectSocket } from '../services/socket';

/**
 * AuthContext
 * -----------
 * Manages TWO completely separate workspace modes:
 *
 * 1. Real Authenticated User (user !== null, isDemo === false)
 *    - Verified with GET /api/auth/me using an HTTP-only JWT cookie.
 *    - Loads real projects from GET /api/projects (MongoDB Atlas).
 *    - Persists only the selected project ID (non-sensitive), always validated
 *      against the user's actual project list.
 *    - Never stores JWT tokens, passwords, or raw API keys in localStorage.
 *
 * 2. Demo User (user === null, isDemo === true)
 *    - Uses only client-side mock data (ShopAPI sample project).
 *    - Never calls protected backend APIs or accesses real user data.
 */
const AuthContext = createContext(null);

const DEMO_FLAG_KEY = 'tracepilot_demo_mode';
const DEMO_PROJECTS_KEY = 'tracepilot_demo_projects_shopapi';
const SELECTED_PROJECT_KEY = 'tracepilot_selected_project_id';
const TIME_RANGE_KEY = 'tracepilot_time_range';
const VALID_RANGES = ['1h', '24h', '7d', '30d'];

function readSavedTimeRange() {
  try {
    const saved = localStorage.getItem(TIME_RANGE_KEY);
    return VALID_RANGES.includes(saved) ? saved : '24h';
  } catch {
    return '24h';
  }
}

function readSavedProjectId() {
  try {
    return localStorage.getItem(SELECTED_PROJECT_KEY) || '';
  } catch {
    return '';
  }
}

function writeSavedProjectId(id) {
  try {
    if (id) {
      localStorage.setItem(SELECTED_PROJECT_KEY, id);
    } else {
      localStorage.removeItem(SELECTED_PROJECT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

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

  // Real user MongoDB projects
  const [realProjects, setRealProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');

  // Demo projects are stored separately and only used when isDemo === true
  const [demoProjects, setDemoProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(DEMO_PROJECTS_KEY);
      return saved ? JSON.parse(saved) : initialProjects;
    } catch {
      return initialProjects;
    }
  });

  const [selectedProjectId, setSelectedProjectIdState] = useState(() => readSavedProjectId());
  const [demoSelectedProjectId, setDemoSelectedProjectId] = useState(
    () => (initialProjects[0] ? initialProjects[0].id : 'shopapi')
  );
  const [timeRange, setTimeRangeState] = useState(readSavedTimeRange);

  const setTimeRange = useCallback((nextRange) => {
    if (!VALID_RANGES.includes(nextRange)) return;
    setTimeRangeState(nextRange);
    try {
      localStorage.setItem(TIME_RANGE_KEY, nextRange);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Persist demo projects locally only when exploring demo mode
  useEffect(() => {
    if (!isDemo) return;
    try {
      localStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(demoProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [demoProjects, isDemo]);

  // Helper that picks a valid selected project from the user's real list
  const syncSelectedRealProject = useCallback((projectList, preferredId) => {
    if (!projectList || projectList.length === 0) {
      setSelectedProjectIdState('');
      writeSavedProjectId('');
      return;
    }
    const candidate = preferredId || readSavedProjectId();
    const exists = projectList.some((p) => p.id === candidate);
    const nextId = exists ? candidate : projectList[0].id;
    setSelectedProjectIdState(nextId);
    writeSavedProjectId(nextId);
  }, []);

  // Load real user's projects from MongoDB
  const refreshProjects = useCallback(async () => {
    if (isDemo) return [];
    setProjectsLoading(true);
    setProjectsError('');
    try {
      const data = await fetchProjects();
      const list = data?.projects || [];
      setRealProjects(list);
      syncSelectedRealProject(list);
      return list;
    } catch (err) {
      setProjectsError(getApiErrorMessage(err, 'Failed to load projects.'));
      setRealProjects([]);
      return [];
    } finally {
      setProjectsLoading(false);
    }
  }, [isDemo, syncSelectedRealProject]);

  // Check if browser already has a valid HTTP-only auth cookie on startup.
  // Demo users do NOT call protected backend endpoints.
  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      if (isDemo) {
        setUser(null);
        setRealProjects([]);
        setAuthLoading(false);
        return;
      }

      try {
        const data = await fetchCurrentUser();
        if (!cancelled && data?.user) {
          setUser(data.user);
          // Fetch real user's projects immediately after session verification
          setProjectsLoading(true);
          try {
            const projData = await fetchProjects();
            if (!cancelled) {
              const list = projData?.projects || [];
              setRealProjects(list);
              syncSelectedRealProject(list);
              setProjectsError('');
            }
          } catch (err) {
            if (!cancelled) {
              setProjectsError(getApiErrorMessage(err, 'Failed to load projects.'));
            }
          } finally {
            if (!cancelled) setProjectsLoading(false);
          }
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          setRealProjects([]);
          setSelectedProjectIdState('');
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
  }, [isDemo, syncSelectedRealProject]);

  // Public project selector setter (isolated per mode)
  function setSelectedProjectId(id) {
    if (isDemo) {
      setDemoSelectedProjectId(id);
      return;
    }
    const isValid = realProjects.some((p) => p.id === id);
    if (isValid) {
      setSelectedProjectIdState(id);
      writeSavedProjectId(id);
    }
  }

  const projects = isDemo ? demoProjects : realProjects;
  const activeProjectId = isDemo ? demoSelectedProjectId : selectedProjectId;
  const activeProject = isDemo
    ? demoProjects.find((p) => p.id === demoSelectedProjectId) || demoProjects[0] || null
    : realProjects.find((p) => p.id === selectedProjectId) || realProjects[0] || null;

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
    setRealProjects([]);
    setSelectedProjectIdState('');
    writeSavedProjectId('');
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
    setProjectsLoading(true);
    try {
      const projData = await fetchProjects();
      const list = projData?.projects || [];
      setRealProjects(list);
      syncSelectedRealProject(list);
      setProjectsError('');
    } catch {
      setRealProjects([]);
      setSelectedProjectIdState('');
    } finally {
      setProjectsLoading(false);
    }
    return data;
  }

  // Enter isolated Demo Mode (never calls backend auth or project APIs)
  function loginAsDemo() {
    setUser(null);
    setRealProjects([]);
    setIsDemo(true);
    setAuthLoading(false);
    try {
      sessionStorage.setItem(DEMO_FLAG_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    if (demoProjects.length > 0) {
      setDemoSelectedProjectId(demoProjects[0].id);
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
      disconnectSocket();
      setUser(null);
      setRealProjects([]);
      setSelectedProjectIdState('');
      writeSavedProjectId('');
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
    disconnectSocket();
    setUser(null);
    setRealProjects([]);
    setSelectedProjectIdState('');
    writeSavedProjectId('');
    return data;
  }

  // Create project (real MongoDB API for authenticated users, local state for Demo Mode)
  async function addProject(project) {
    if (isDemo) {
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
      setDemoSelectedProjectId(newProject.id);
      return newProject;
    }

    const data = await createProjectApi({
      name: project.name,
      description: project.description,
      environment: project.environment,
    });
    const created = data.project;
    setRealProjects((prev) => [created, ...prev]);
    setSelectedProjectIdState(created.id);
    writeSavedProjectId(created.id);
    return created;
  }

  // Update project (real MongoDB API or local Demo Mode)
  async function updateProject(id, updates) {
    if (isDemo) {
      setDemoProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
      return;
    }

    const data = await updateProjectApi(id, updates);
    const updated = data.project;
    setRealProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  }

  // Delete project (real MongoDB API deletes associated keys first; resets selection safely)
  async function deleteProject(id) {
    if (isDemo) {
      setDemoProjects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (demoSelectedProjectId === id) {
          setDemoSelectedProjectId(next[0]?.id || '');
        }
        return next;
      });
      return;
    }

    const data = await deleteProjectApi(id);
    setRealProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (selectedProjectId === id) {
        syncSelectedRealProject(next);
      }
      return next;
    });
    return data;
  }

  // Keep activeProjectKeyCount synced cleanly when keys are generated/revoked
  function adjustProjectKeyCount(projectId, delta) {
    if (isDemo) return;
    setRealProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, activeKeyCount: Math.max(0, (p.activeKeyCount || 0) + delta) }
          : p
      )
    );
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
    projectsLoading,
    projectsError,
    refreshProjects,
    activeProject,
    selectedProjectId: activeProjectId,
    setSelectedProjectId,
    addProject,
    updateProject,
    deleteProject,
    adjustProjectKeyCount,
    timeRange,
    setTimeRange,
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
