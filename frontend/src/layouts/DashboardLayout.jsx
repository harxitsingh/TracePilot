import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Route,
  AlertTriangle,
  Gauge,
  Database,
  Server,
  GitCompareArrows,
  Bell,
  FolderKanban,
  KeyRound,
  Settings,
  BookOpen,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Search,
  ChevronDown,
  Clock,
  Check,
  User,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import EmptyWorkspace from '../components/common/EmptyWorkspace';
import ThemeToggleButton from '../components/common/ThemeToggle';
import CommandPalette from '../components/modals/CommandPalette';
import { useAuth } from '../context/AuthContext';
import { fetchAlertHistory, markAlertsReadApi } from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';

const SIDEBAR_STORAGE_KEY = 'tracepilot_sidebar_collapsed';

const navGroups = [
  {
    label: 'Monitoring',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/live-requests', label: 'Live Requests', icon: Radio, badge: 'LIVE' },
      { to: '/dashboard/endpoints', label: 'Endpoints', icon: Route },
      { to: '/dashboard/errors', label: 'Errors', icon: AlertTriangle },
      { to: '/dashboard/performance', label: 'Performance', icon: Gauge },
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      { to: '/dashboard/database', label: 'Database', icon: Database },
      { to: '/dashboard/server-health', label: 'Server Health', icon: Server },
      { to: '/dashboard/deployments', label: 'Deployments', icon: GitCompareArrows },
      { to: '/dashboard/alerts', label: 'Alerts', icon: Bell },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard/projects', label: 'Projects', icon: FolderKanban },
      { to: '/dashboard/api-keys', label: 'API Keys', icon: KeyRound },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
      { to: '/dashboard/docs', label: 'Documentation', icon: BookOpen },
    ],
  },
];

const timeRanges = [
  { value: '1h', label: 'Last 1h' },
  { value: '24h', label: 'Last 24h' },
  { value: '7d', label: 'Last 7d' },
  { value: '30d', label: 'Last 30d' },
];

const sampleNotifications = [
  { id: 1, title: 'Payment endpoint spike', detail: 'POST /api/payments averaged 412ms', time: '4m ago' },
  { id: 2, title: 'Deployment compared', detail: 'Version 2.0 regression on /api/services', time: '28m ago' },
  { id: 3, title: 'Alert rule active', detail: 'Error Spike Monitor threshold set to 3%', time: '2h ago' },
];

function readCollapsedPref() {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsedPref);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [alertFeed, setAlertFeed] = useState([]);

  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    isDemo,
    logout,
    projects,
    activeProject,
    selectedProjectId,
    setSelectedProjectId,
    timeRange,
    setTimeRange,
  } = useAuth();

  const headerRef = useRef(null);
  const mobileDrawerRef = useRef(null);
  const mobileMenuBtnRef = useRef(null);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function closeAllMenus() {
    setProjectOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }

  // Close topbar dropdowns on outside click OR Escape key
  useEffect(() => {
    function handleOutside(e) {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        closeAllMenus();
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        closeAllMenus();
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K (Command Palette), [ (toggle desktop sidebar)
  useEffect(() => {
    function handleGlobalShortcuts(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        closeAllMenus();
        setCommandOpen((prev) => !prev);
        return;
      }

      const tag = document.activeElement?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (!isEditable && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === '[') {
        toggleCollapsed();
      }
    }
    document.addEventListener('keydown', handleGlobalShortcuts);
    return () => document.removeEventListener('keydown', handleGlobalShortcuts);
  }, []);

  // Accessible mobile drawer focus management & scroll lock
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = setTimeout(() => {
      const firstBtn = mobileDrawerRef.current?.querySelector('button, a');
      firstBtn?.focus();
    }, 0);

    function trapTab(e) {
      if (e.key !== 'Tab' || !mobileDrawerRef.current) return;
      const focusables = Array.from(
        mobileDrawerRef.current.querySelectorAll('a[href], button:not([disabled])')
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', trapTab);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', trapTab);
      document.body.style.overflow = prevOverflow;
      mobileMenuBtnRef.current?.focus();
    };
  }, [mobileOpen]);

  // Load real alert notifications & subscribe to live Socket.IO alerts for active project
  useEffect(() => {
    if (isDemo || !activeProject?.id) {
      setAlertFeed([]);
      if (isDemo) disconnectSocket();
      return undefined;
    }

    let cancelled = false;
    fetchAlertHistory(activeProject.id)
      .then((data) => {
        if (!cancelled) setAlertFeed(data?.history || []);
      })
      .catch(() => {
        if (!cancelled) setAlertFeed([]);
      });

    const socket = getSocket();
    const join = () => socket.emit('project:join', activeProject.id);
    if (socket.connected) join();
    socket.on('connect', join);

    const onAlert = (alert) => {
      setAlertFeed((prev) => [{ ...alert, read: false }, ...prev.slice(0, 19)]);
    };
    socket.on('alert:triggered', onAlert);

    return () => {
      cancelled = true;
      socket.off('connect', join);
      socket.off('alert:triggered', onAlert);
    };
  }, [isDemo, activeProject?.id]);

  async function handleLogout() {
    disconnectSocket();
    await logout();
    navigate('/login');
  }

  const unreadAlerts = !isDemo && alertFeed.some((a) => !a.read);

  async function handleOpenNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    setProjectOpen(false);
    setProfileOpen(false);
    if (next && !isDemo && activeProject?.id && unreadAlerts) {
      try {
        await markAlertsReadApi(activeProject.id);
        setAlertFeed((prev) => prev.map((a) => ({ ...a, read: true })));
      } catch {
        // Ignore read receipt failures
      }
    }
  }

  function renderNavContent(isMobile = false) {
    return (
      <div className="flex h-full flex-col">
        {/* Sidebar Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link to="/" className="rounded-md focus:outline-none">
            <Logo size={26} showWordmark={!collapsed || isMobile} />
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-text-muted hover:bg-surface-hover hover:text-text"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="rounded-md p-1.5 text-text-subtle transition-colors hover:bg-surface-hover hover:text-text"
              title={collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
          <div className="space-y-5">
            {navGroups.map((group) => (
              <div key={group.label}>
                {(!collapsed || isMobile) && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                    {group.label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileOpen(false)}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                            isActive
                              ? 'bg-primary/15 text-text ring-1 ring-inset ring-primary/35'
                              : 'text-text-muted hover:bg-surface-hover hover:text-text'
                          } ${collapsed && !isMobile ? 'justify-center' : ''}`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <>
                            <span className="truncate">{item.label}</span>
                            {item.badge && (
                              <span className="ml-auto flex items-center gap-1 rounded bg-success/10 px-1.5 py-0.5 text-[9px] font-semibold text-success-text">
                                <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-success" />
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* Mobile Time Range Selector */}
        {isMobile && (
          <div className="shrink-0 border-t border-border px-3 py-3">
            <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              Time Range
            </p>
            <div className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-surface p-0.5">
              {timeRanges.map((tr) => (
                <button
                  key={tr.value}
                  type="button"
                  onClick={() => {
                    setTimeRange(tr.value);
                    setMobileOpen(false);
                  }}
                  className={`mono-text rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                    timeRange === tr.value
                      ? 'bg-primary text-white'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {tr.value}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Logout Footer */}
        <div className="shrink-0 border-t border-border p-3">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed && !isMobile ? (isDemo ? 'Exit Demo Mode' : 'Logout') : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-text-muted transition-colors hover:bg-danger/10 hover:text-danger-text ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>{isDemo ? 'Exit Demo Mode' : 'Logout'}</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-bg text-text">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-border bg-bg-subtle transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="relative z-10 h-full w-64 border-r border-border bg-bg-subtle shadow-popover"
          >
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-bg/95 px-3 backdrop-blur-md sm:gap-3 sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {/* Mobile menu toggle */}
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:text-text lg:hidden"
              aria-label="Open sidebar"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Project Selector */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => {
                  setProjectOpen((p) => !p);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                aria-expanded={projectOpen}
                aria-haspopup="menu"
                className="flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-text shadow-sm transition-colors hover:border-border-strong sm:gap-2 sm:px-3"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    !activeProject
                      ? 'bg-text-subtle'
                      : activeProject?.status === 'degraded'
                      ? 'bg-warning'
                      : 'bg-success'
                  }`}
                />
                <span className="max-w-[110px] truncate text-xs font-medium sm:max-w-[150px] sm:text-sm lg:max-w-[175px]">
                  {activeProject ? activeProject.name : 'No projects yet'}
                </span>
                {activeProject && (
                  <span className="hidden shrink-0 rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[10px] capitalize text-text-muted md:inline">
                    {activeProject.environment}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-text-subtle" />
              </button>

              {projectOpen && (
                <div
                  role="menu"
                  aria-label="Switch active project"
                  className="animate-fade-in absolute left-0 z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-1.5 shadow-popover"
                >
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                    {isDemo ? 'Switch Demo Project' : 'Your Projects'}
                  </p>
                  {projects.length === 0 ? (
                    <p className="px-2.5 py-2 text-xs text-text-subtle">
                      No projects yet. Create one to generate API keys.
                    </p>
                  ) : (
                    projects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSelectedProjectId(proj.id);
                          setProjectOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-hover"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text">{proj.name}</p>
                          <p className="mono-text text-[11px] capitalize text-text-subtle">
                            {proj.environment}
                          </p>
                        </div>
                        {proj.id === selectedProjectId && (
                          <Check className="h-4 w-4 shrink-0 text-primary-text" />
                        )}
                      </button>
                    ))
                  )}
                  <div className="mt-1 border-t border-border pt-1">
                    <Link
                      to="/dashboard/projects"
                      onClick={() => setProjectOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary-text hover:bg-primary/10"
                    >
                      {isDemo ? 'Manage demo projects →' : 'Manage projects →'}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Command Palette Trigger (replaces non-functional globalSearch) */}
            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setCommandOpen(true);
              }}
              aria-label="Open command palette (Ctrl+K)"
              className="hidden h-9 shrink-0 items-center justify-between gap-2.5 whitespace-nowrap rounded-lg border border-border bg-surface px-3 text-xs text-text-subtle transition-colors hover:border-border-strong hover:text-text xl:flex xl:w-52 2xl:w-64"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Quick jump...</span>
              </span>
              <kbd className="mono-text shrink-0 whitespace-nowrap rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[10px] text-text-subtle">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* Compact Command Palette button below xl */}
            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setCommandOpen(true);
              }}
              aria-label="Open command palette"
              title="Command palette (Ctrl+K)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-border-strong hover:text-text xl:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Demo mode indicator */}
            {isDemo && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-secondary/30 bg-secondary/10 px-2 py-1 text-[10px] font-semibold text-secondary-text sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
                title="Isolated workspace using sample ShopAPI data"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                <span className="hidden sm:inline">Demo Mode</span>
                <span className="sm:hidden">Demo</span>
              </span>
            )}

            {/* Time Range Filter */}
            <div
              role="group"
              aria-label="Time range selector"
              className="hidden items-center gap-1 rounded-lg border border-border bg-surface p-0.5 sm:flex"
            >
              <Clock className="ml-2 mr-1 h-3.5 w-3.5 text-text-subtle" />
              {timeRanges.map((tr) => (
                <button
                  key={tr.value}
                  type="button"
                  aria-pressed={timeRange === tr.value}
                  onClick={() => setTimeRange(tr.value)}
                  className={`mono-text rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    timeRange === tr.value
                      ? 'bg-primary text-white'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {tr.value}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <ThemeToggleButton />

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={handleOpenNotifications}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-border-strong hover:text-text"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {(isDemo || unreadAlerts) && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary-text" />
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications panel"
                  className="animate-fade-in absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-2 shadow-popover"
                >
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className="text-xs font-semibold text-text">Notifications</span>
                    <span className="text-[11px] text-text-subtle">
                      {isDemo ? 'Demo Feed' : `${alertFeed.length} recent`}
                    </span>
                  </div>
                  {isDemo ? (
                    <div className="mt-1 divide-y divide-border">
                      {sampleNotifications.map((item) => (
                        <div key={item.id} className="px-2 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-text">{item.title}</p>
                            <span className="mono-text text-[10px] text-text-subtle">{item.time}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-text-muted">{item.detail}</p>
                        </div>
                      ))}
                    </div>
                  ) : alertFeed.length > 0 ? (
                    <div className="mt-1 max-h-72 divide-y divide-border overflow-y-auto">
                      {alertFeed.slice(0, 8).map((item) => (
                        <div key={item.id} className="px-2 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-text">{item.ruleName}</p>
                            <span className="mono-text text-[10px] text-text-subtle">
                              {new Date(item.triggeredAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-text-muted">{item.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-2 py-5 text-center text-xs text-text-subtle">
                      No triggered alerts yet for this project.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setProjectOpen(false);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm transition-colors hover:border-border-strong sm:gap-2 sm:px-2.5"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary-text">
                  {user?.name ? user.name.charAt(0).toUpperCase() : isDemo ? 'D' : <User className="h-3.5 w-3.5" />}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-text sm:inline">
                  {user?.name || 'Demo User'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-text-subtle" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="User menu"
                  className="animate-fade-in absolute right-0 z-50 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-popover"
                >
                  <div className="border-b border-border px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-text">
                      {user?.name || 'Demo User'}
                    </p>
                    <p className="truncate text-[11px] text-text-subtle">
                      {user?.email || 'Isolated Demo Mode (mock data)'}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/dashboard/settings"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-text-muted hover:bg-surface-hover hover:text-text"
                    >
                      Settings
                    </Link>
                    <Link
                      to="/dashboard/api-keys"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-text-muted hover:bg-surface-hover hover:text-text"
                    >
                      API Keys
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-text-muted hover:bg-surface-hover hover:text-text"
                    >
                      Back to Landing Page
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-danger-text hover:bg-danger/10"
                    >
                      {isDemo ? 'Exit Demo Mode' : 'Logout'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
          {!isDemo &&
          projects.length === 0 &&
          ![
            '/dashboard/projects',
            '/dashboard/api-keys',
            '/dashboard/settings',
            '/dashboard/docs',
          ].includes(location.pathname) ? (
            <div className="py-8">
              <EmptyWorkspace hasProjects={false} />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
