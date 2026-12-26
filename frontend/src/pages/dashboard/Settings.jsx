import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Lock, Loader2, Eye, EyeOff, Info, Palette } from 'lucide-react';
import { ThemePreferenceSelector } from '../../components/common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';

export default function Settings() {
  const { user, isDemo, updateProfile, changePassword, activeProject, updateProject } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || 'Demo User');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [projectForm, setProjectForm] = useState({
    name: activeProject?.name || '',
    environment: activeProject?.environment || 'Production',
    baseUrl: activeProject?.baseUrl || '',
  });

  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    slackDigest: true,
    regressionWarnings: true,
    weeklyReport: false,
  });

  useEffect(() => {
    setName(user?.name || 'Demo User');
  }, [user]);

  useEffect(() => {
    if (activeProject) {
      setProjectForm({
        name: activeProject.name,
        environment: activeProject.environment,
        baseUrl: activeProject.baseUrl,
      });
    }
  }, [activeProject]);

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileError('');

    if (isDemo) {
      setProfileError('Profile updates are disabled in Demo Mode. Sign in with a real account.');
      return;
    }

    if (name.trim().length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }

    setProfileLoading(true);
    try {
      await updateProfile({ name: name.trim() });
      showToast({ type: 'success', message: 'Profile updated in MongoDB.' });
    } catch (err) {
      setProfileError(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPasswordError('');

    if (isDemo) {
      setPasswordError('Password changes are disabled in Demo Mode.');
      return;
    }

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword({ currentPassword, newPassword });
      showToast({ type: 'info', message: 'Password updated. Please sign in again.' });
      navigate('/login');
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Failed to change password.'));
    } finally {
      setPasswordLoading(false);
    }
  }

  function handleProjectSave(e) {
    e.preventDefault();
    if (activeProject && isDemo) {
      updateProject(activeProject.id, projectForm);
      showToast({ type: 'success', message: 'Demo project settings updated locally.' });
    }
  }

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage appearance preferences, account profile, password security, and notification
          previews.
        </p>
      </div>

      {isDemo && (
        <div className="flex items-start gap-2.5 rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-xs text-text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary-text" />
          <span>
            You are viewing <strong className="text-secondary-text">Demo Mode</strong>. Account
            profile updates and password changes are isolated and disabled for demo users.
          </span>
        </div>
      )}

      {/* Appearance Preferences (works in both Demo & Real accounts; persisted to localStorage) */}
      <section className="card-surface space-y-4 p-6">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text">
              <Palette className="h-4 w-4 text-primary-text" />
              Appearance
            </h2>
            <p className="mt-0.5 text-xs text-text-subtle">
              Choose Light, Dark, or follow your operating system setting. Saved automatically in
              your browser.
            </p>
          </div>
        </div>
        <ThemePreferenceSelector />
      </section>

      {/* Profile Settings */}
      <form onSubmit={handleProfileSave} className="card-surface space-y-4 p-6">
        <div className="border-b border-border pb-3">
          <h2 className="text-sm font-semibold text-text">Profile Settings</h2>
          <p className="text-xs text-text-subtle">
            {isDemo
              ? 'Read-only preview profile in Demo Mode'
              : 'Changes are saved directly to your MongoDB account'}
          </p>
        </div>

        {profileError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger-text"
          >
            {profileError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="settings-name">
              Full Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={name}
              disabled={isDemo}
              onChange={(e) => setName(e.target.value)}
              className="input-field disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="settings-email">
              Email (read-only)
            </label>
            <input
              id="settings-email"
              type="email"
              value={user?.email || 'demo@tracepilot.dev'}
              disabled
              className="input-field cursor-not-allowed opacity-60"
            />
          </div>
        </div>

        <button type="submit" disabled={isDemo || profileLoading} className="btn-primary">
          {profileLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Save Profile
        </button>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="card-surface space-y-4 p-6">
        <div className="flex items-start justify-between border-b border-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Change Password</h2>
            <p className="text-xs text-text-subtle">
              Updating your password invalidates all previous sessions and asks you to sign in
              again.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
            className="rounded p-1 text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
          >
            {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger-text"
          >
            {passwordError}
          </div>
        )}

        <div>
          <label className="label-text" htmlFor="current-password">
            Current Password
          </label>
          <input
            id="current-password"
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            disabled={isDemo}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="input-field disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="new-password">
              New Password
            </label>
            <input
              id="new-password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              disabled={isDemo}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-field disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="confirm-new-password">
              Confirm New Password
            </label>
            <input
              id="confirm-new-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              disabled={isDemo}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="input-field disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>

        <button type="submit" disabled={isDemo || passwordLoading} className="btn-secondary">
          {passwordLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          Update Password
        </button>
      </form>

      {/* Project Settings (Demo Mode only) */}
      {isDemo && activeProject && (
        <form onSubmit={handleProjectSave} className="card-surface space-y-4 p-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-sm font-semibold text-text">Demo Project Settings</h2>
            <p className="text-xs text-text-subtle">Local mock defaults for {activeProject.name}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="demo-proj-name" className="label-text">
                Project Name
              </label>
              <input
                id="demo-proj-name"
                type="text"
                value={projectForm.name}
                onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="demo-proj-env" className="label-text">
                Environment
              </label>
              <select
                id="demo-proj-env"
                value={projectForm.environment}
                onChange={(e) => setProjectForm({ ...projectForm, environment: e.target.value })}
                className="input-field"
              >
                <option>Production</option>
                <option>Staging</option>
                <option>Development</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="demo-proj-url" className="label-text">
              API Base URL
            </label>
            <input
              id="demo-proj-url"
              type="text"
              value={projectForm.baseUrl}
              onChange={(e) => setProjectForm({ ...projectForm, baseUrl: e.target.value })}
              className="input-field mono-text"
            />
          </div>

          <button type="submit" className="btn-secondary">
            Update Demo Project
          </button>
        </form>
      )}

      {/* Notification Preferences (explicitly marked UI preview only) */}
      <div className="card-surface space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Notification Channels</h2>
            <p className="text-xs text-text-subtle">
              UI preview only — alerts currently deliver in-app via Socket.IO; email &amp; Slack
              transports are not configured in this backend.
            </p>
          </div>
          <span className="rounded border border-border bg-surface-inset px-2 py-0.5 text-[10px] font-medium uppercase text-text-subtle">
            Preview Only
          </span>
        </div>

        <div className="space-y-3">
          {[
            [
              'emailAlerts',
              'Email threshold alerts',
              'Planned transport when SMTP credentials are configured.',
            ],
            [
              'slackDigest',
              'Slack incident alerts',
              'Planned webhook delivery to team channels.',
            ],
            [
              'regressionWarnings',
              'Deployment regressions',
              'Preview toggle for future automated release warnings.',
            ],
            [
              'weeklyReport',
              'Weekly performance summary',
              'Preview toggle for scheduled weekly digests.',
            ],
          ].map(([key, title, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-1">
              <div>
                <p className="text-sm font-medium text-text">{title}</p>
                <p className="text-xs text-text-subtle">{desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifications[key]}
                aria-label={title}
                onClick={() => {
                  setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
                  showToast({
                    type: 'info',
                    message: `${title} preview updated locally (in-app alerts remain active).`,
                  });
                }}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                  notifications[key] ? 'bg-primary' : 'bg-border-strong'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                    notifications[key] ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
