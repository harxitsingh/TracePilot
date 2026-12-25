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
import { useAuth } from '../context/AuthContext';
import { fetchAlertHistory, markAlertsReadApi } from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';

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

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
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
    globalSearch,
    setGlobalSearch,
  } = useAuth();

  const headerRef = useRef(null);

  // Close topbar dropdowns when clicking outside
  useEffect(() => {
    function handleOutside(e) {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setProjectOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Load real alert notifications & subscribe to live Socket.IO alerts for active project
  useEffect(() => {
    if (isDemo || !activeProject?.id) {
      setAlertFeed([]);
      if (isDemo) disconnectSocket();
      return;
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
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#27272A] px-4">
          <Link to="/" className="focus:outline-none">
            <Logo size={26} showWordmark={!collapsed || isMobile} />
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="rounded-md p-1.5 text-[#71717A] transition-colors hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-5">
            {navGroups.map((group) => (
              <div key={group.label}>
                {(!collapsed || isMobile) && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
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
                              ? 'bg-[#8B5CF6]/15 text-[#FAFAFA] ring-1 ring-inset ring-[#8B5CF6]/30'
                              : 'text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]'
                          } ${collapsed && !isMobile ? 'justify-center' : ''}`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {(!collapsed || isMobile) && (
                          <>
                            <span className="truncate">{item.label}</span>
                            {item.badge && (
                              <span className="ml-auto flex items-center gap-1 rounded bg-[#22C55E]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#22C55E]">
                                <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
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

        {/* Mobile Time Range Selector (desktop shows this in the topbar) */}
        {isMobile && (
          <div className="shrink-0 border-t border-[#27272A] px-3 py-3">
            <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
              Time Range
            </p>
            <div className="grid grid-cols-4 gap-1 rounded-lg border border-[#27272A] bg-[#141417] p-0.5">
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
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tr.value}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Logout Footer */}
        <div className="shrink-0 border-t border-[#27272A] p-3">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed && !isMobile ? 'Logout' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#A1A1AA] transition-colors hover:bg-[#EF4444]/10 hover:text-[#EF4444] ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>Logout</span>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#09090B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#27272A] bg-[#0C0C0F] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#27272A] bg-[#0C0C0F]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[#27272A] bg-[#09090B]/95 px-3 backdrop-blur-md sm:gap-3 sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] lg:hidden"
              aria-label="Open sidebar"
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
                className="flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-sm text-[#FAFAFA] transition-colors hover:border-[#3F3F46] sm:gap-2 sm:px-3"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    !activeProject
                      ? 'bg-[#71717A]'
                      : activeProject?.status === 'degraded'
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#22C55E]'
                  }`}
                />
                <span className="max-w-[115px] truncate text-xs font-medium sm:max-w-[140px] sm:text-sm lg:max-w-[160px]">
                  {activeProject ? activeProject.name : 'No projects yet'}
                </span>
                {activeProject && (
                  <span className="hidden shrink-0 rounded bg-[#27272A] px-1.5 py-0.5 text-[10px] capitalize text-[#A1A1AA] md:inline">
                    {activeProject.environment}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              </button>

              {projectOpen && (
                <div className="animate-fade-in absolute left-0 z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-xl border border-[#27272A] bg-[#141417] p-1.5 shadow-2xl">
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                    {isDemo ? 'Switch Demo Project' : 'Your Projects'}
                  </p>
                  {projects.length === 0 ? (
                    <p className="px-2.5 py-2 text-xs text-[#71717A]">
                      No projects yet. Create one to generate API keys.
                    </p>
                  ) : (
                    projects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(proj.id);
                          setProjectOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-[#1B1B1F]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#FAFAFA]">{proj.name}</p>
                          <p className="mono-text text-[11px] capitalize text-[#71717A]">
                            {proj.environment}
                          </p>
                        </div>
                        {proj.id === selectedProjectId && (
                          <Check className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                        )}
                      </button>
                    ))
                  )}
                  <div className="mt-1 border-t border-[#27272A] pt-1">
                    <Link
                      to="/dashboard/projects"
                      onClick={() => setProjectOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8B5CF6] hover:bg-[#8B5CF6]/10"
                    >
                      {isDemo ? 'Manage demo projects →' : 'Manage projects →'}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Global Search (hidden on tiny screens) */}
            <div className="relative hidden w-60 xl:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search endpoints, errors..."
                className="w-full rounded-lg border border-[#27272A] bg-[#141417] py-1.5 pl-9 pr-3 text-xs text-[#FAFAFA] placeholder-[#71717A] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Demo mode pill (only visible in Demo Mode) */}
            {isDemo && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-1 text-[10px] font-medium text-[#22D3EE] sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
                title="Isolated workspace using sample ShopAPI data"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                <span className="hidden sm:inline">Demo Mode</span>
                <span className="sm:hidden">Demo</span>
              </span>
            )}

            {/* Time Range Filter */}
            <div className="hidden items-center gap-1 rounded-lg border border-[#27272A] bg-[#141417] p-0.5 sm:flex">
              <Clock className="ml-2 mr-1 h-3.5 w-3.5 text-[#71717A]" />
              {timeRanges.map((tr) => (
                <button
                  key={tr.value}
                  type="button"
                  onClick={() => setTimeRange(tr.value)}
                  className={`mono-text rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    timeRange === tr.value
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tr.value}
                </button>
              ))}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={handleOpenNotifications}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#141417] text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {(isDemo || unreadAlerts) && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                )}
              </button>

              {notifOpen && (
                <div className="animate-fade-in absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-[#27272A] bg-[#141417] p-2 shadow-2xl">
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className="text-xs font-semibold text-[#FAFAFA]">Notifications</span>
                    <span className="text-[11px] text-[#71717A]">
                      {isDemo ? 'Demo Feed' : `${alertFeed.length} recent`}
                    </span>
                  </div>
                  {isDemo ? (
                    <div className="mt-1 divide-y divide-[#27272A]">
                      {sampleNotifications.map((item) => (
                        <div key={item.id} className="px-2 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#FAFAFA]">{item.title}</p>
                            <span className="mono-text text-[10px] text-[#71717A]">{item.time}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#A1A1AA]">{item.detail}</p>
                        </div>
                      ))}
                    </div>
                  ) : alertFeed.length > 0 ? (
                    <div className="mt-1 max-h-72 divide-y divide-[#27272A] overflow-y-auto">
                      {alertFeed.slice(0, 8).map((item) => (
                        <div key={item.id} className="px-2 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#FAFAFA]">{item.ruleName}</p>
                            <span className="mono-text text-[10px] text-[#71717A]">
                              {new Date(item.triggeredAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#A1A1AA]">{item.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-2 py-5 text-center text-xs text-[#71717A]">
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
                className="flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#141417] px-2 py-1.5 text-sm transition-colors hover:border-[#3F3F46] sm:gap-2 sm:px-2.5"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5CF6]/20 text-[11px] font-semibold text-[#A78BFA]">
                  {user?.name ? user.name.charAt(0).toUpperCase() : isDemo ? 'D' : <User className="h-3.5 w-3.5" />}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-[#FAFAFA] sm:inline">
                  {user?.name || 'Demo User'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
              </button>

              {profileOpen && (
                <div className="animate-fade-in absolute right-0 z-50 mt-2 w-56 rounded-xl border border-[#27272A] bg-[#141417] p-1.5 shadow-2xl">
                  <div className="border-b border-[#27272A] px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                      {user?.name || 'Demo User'}
                    </p>
                    <p className="truncate text-[11px] text-[#71717A]">
                      {user?.email || 'Isolated Demo Mode (mock data)'}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/dashboard/settings"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                    >
                      Settings
                    </Link>
                    <Link
                      to="/dashboard/api-keys"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                    >
                      API Keys
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                    >
                      Back to Landing Page
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[#EF4444] hover:bg-[#EF4444]/10"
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
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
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
    </div>
  );
}
