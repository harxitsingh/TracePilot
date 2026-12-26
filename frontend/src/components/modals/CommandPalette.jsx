import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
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
  Sun,
  Moon,
  Monitor,
  Clock,
  Check,
  ArrowRight,
} from 'lucide-react';
import AccessibleModal from './AccessibleModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const ROUTE_ITEMS = [
  { id: 'nav-overview', label: 'Overview', group: 'Pages', to: '/dashboard', icon: LayoutDashboard, keywords: 'home summary kpis metrics' },
  { id: 'nav-live', label: 'Live Requests', group: 'Pages', to: '/dashboard/live-requests', icon: Radio, keywords: 'stream http logs socket' },
  { id: 'nav-endpoints', label: 'Endpoints', group: 'Pages', to: '/dashboard/endpoints', icon: Route, keywords: 'routes latency api methods' },
  { id: 'nav-errors', label: 'Errors', group: 'Pages', to: '/dashboard/errors', icon: AlertTriangle, keywords: '5xx exceptions stack trace fingerprint' },
  { id: 'nav-perf', label: 'Performance', group: 'Pages', to: '/dashboard/performance', icon: Gauge, keywords: 'p95 p99 percentile slow throughput' },
  { id: 'nav-db', label: 'Database', group: 'Pages', to: '/dashboard/database', icon: Database, keywords: 'mongodb mongoose queries models' },
  { id: 'nav-health', label: 'Server Health', group: 'Pages', to: '/dashboard/server-health', icon: Server, keywords: 'cpu memory heap rss event loop uptime' },
  { id: 'nav-deploys', label: 'Deployments', group: 'Pages', to: '/dashboard/deployments', icon: GitCompareArrows, keywords: 'releases compare versions before after' },
  { id: 'nav-alerts', label: 'Alerts', group: 'Pages', to: '/dashboard/alerts', icon: Bell, keywords: 'rules thresholds cooldown notifications' },
  { id: 'nav-projects', label: 'Projects', group: 'Pages', to: '/dashboard/projects', icon: FolderKanban, keywords: 'workspace create edit environment' },
  { id: 'nav-keys', label: 'API Keys', group: 'Pages', to: '/dashboard/api-keys', icon: KeyRound, keywords: 'tokens sha256 sdk secret revoke' },
  { id: 'nav-settings', label: 'Settings', group: 'Pages', to: '/dashboard/settings', icon: Settings, keywords: 'profile password appearance theme' },
  { id: 'nav-docs', label: 'Documentation', group: 'Pages', to: '/dashboard/docs', icon: BookOpen, keywords: 'sdk express guide config' },
];

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const { projects, selectedProjectId, setSelectedProjectId, timeRange, setTimeRange } = useAuth();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const items = useMemo(() => {
    const projectItems = projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `Switch project: ${p.name}`,
      meta: p.environment,
      group: 'Projects',
      active: p.id === selectedProjectId,
      icon: FolderKanban,
      keywords: `project switch ${p.name} ${p.environment}`,
      action: () => setSelectedProjectId(p.id),
    }));

    const navItems = ROUTE_ITEMS.map((r) => ({
      ...r,
      meta: r.to.replace('/dashboard', '') || '/overview',
      action: () => navigate(r.to),
    }));

    const rangeItems = ['1h', '24h', '7d', '30d'].map((r) => ({
      id: `range-${r}`,
      label: `Time range: Last ${r}`,
      group: 'Time Window',
      active: timeRange === r,
      icon: Clock,
      keywords: `time range window ${r}`,
      action: () => setTimeRange(r),
    }));

    const themeItems = [
      { id: 'theme-light', label: 'Theme: Light Mode', val: 'light', icon: Sun },
      { id: 'theme-dark', label: 'Theme: Dark Mode', val: 'dark', icon: Moon },
      { id: 'theme-system', label: 'Theme: System Preference', val: 'system', icon: Monitor },
    ].map((t) => ({
      id: t.id,
      label: t.label,
      group: 'Appearance',
      active: theme === t.val,
      icon: t.icon,
      keywords: `theme appearance color mode ${t.val}`,
      action: () => setTheme(t.val),
    }));

    const all = [...navItems, ...projectItems, ...rangeItems, ...themeItems];
    const q = query.trim().toLowerCase();
    if (!q) return [...navItems.slice(0, 7), ...projectItems, ...themeItems];

    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  }, [projects, selectedProjectId, setSelectedProjectId, navigate, timeRange, setTimeRange, theme, setTheme, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function executeItem(item) {
    if (!item) return;
    item.action();
    onClose();
  }

  function handleKeyDown(e) {
    if (items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(items[activeIndex]);
    }
  }

  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      labelledBy="cmdk-title"
      maxWidth="max-w-lg"
      initialFocusRef={inputRef}
    >
      <div onKeyDown={handleKeyDown} className="-m-6">
        <h2 id="cmdk-title" className="sr-only">
          Command Palette
        </h2>

        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-text-subtle" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, switch project, change theme or range..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-text placeholder-text-subtle focus:outline-none"
          />
          <kbd className="mono-text hidden rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[10px] text-text-subtle sm:inline">
            ESC
          </kbd>
        </div>

        <div
          role="listbox"
          aria-label="Available commands"
          className="max-h-80 overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-text-subtle">
              No matching pages, projects, or actions for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            items.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => executeItem(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'bg-primary/12 text-text'
                      : 'text-text-muted hover:bg-surface-hover hover:text-text'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-primary-text' : 'text-text-subtle'
                      }`}
                    />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {item.meta && (
                      <span className="mono-text rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[10px] capitalize text-text-subtle">
                        {item.meta}
                      </span>
                    )}
                    {item.active ? (
                      <Check className="h-3.5 w-3.5 text-success-text" />
                    ) : (
                      isSelected && <ArrowRight className="h-3.5 w-3.5 text-primary-text" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-inset px-4 py-2 text-[11px] text-text-subtle">
          <span>Use ↑ ↓ arrows to navigate, Enter to run</span>
          <span className="mono-text">Ctrl+K / ⌘K</span>
        </div>
      </div>
    </AccessibleModal>
  );
}
