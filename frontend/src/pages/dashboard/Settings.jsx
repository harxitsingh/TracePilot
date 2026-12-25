import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Save, Lock, Loader2, Eye, EyeOff, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function Settings() {
  const { user, isDemo, updateProfile, changePassword, activeProject, updateProject } = useAuth();
  const navigate = useNavigate();

  // Profile form state (synced with real user from backend when loaded)
  const [name, setName] = useState(user?.name || 'Demo User');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Change password form state (real users only)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Demo-only project settings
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

  const [savedBanner, setSavedBanner] = useState('');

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

  function flashSaved(msg) {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(''), 2800);
  }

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
      flashSaved('Profile updated in MongoDB.');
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
      // Previous session invalidated by backend — redirect to login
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
      flashSaved('Demo project settings updated locally.');
    }
  }

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Manage your account profile, password security, and preferences.
          </p>
        </div>
        {savedBanner && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1.5 text-xs text-[#22C55E]">
            <Check className="h-3.5 w-3.5" />
            {savedBanner}
          </span>
        )}
      </div>

      {isDemo && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/5 px-4 py-3 text-xs text-[#A1A1AA]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
          <span>
            You are viewing <strong className="text-[#22D3EE]">Demo Mode</strong>. Account profile
            updates and password changes are isolated and disabled for demo users.
          </span>
        </div>
      )}

      {/* Profile Settings */}
      <form onSubmit={handleProfileSave} className="card-surface space-y-4 p-6">
        <div className="border-b border-[#27272A] pb-3">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Profile Settings</h2>
          <p className="text-xs text-[#71717A]">
            {isDemo
              ? 'Read-only preview profile in Demo Mode'
              : 'Changes are saved directly to your MongoDB account'}
          </p>
        </div>

        {profileError && (
          <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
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

        <button
          type="submit"
          disabled={isDemo || profileLoading}
          className="btn-primary"
        >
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
        <div className="flex items-start justify-between border-b border-[#27272A] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Change Password</h2>
            <p className="text-xs text-[#71717A]">
              Updating your password invalidates all previous sessions and asks you to sign in again.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            className="text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            {showPasswords ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        {passwordError && (
          <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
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

        <button
          type="submit"
          disabled={isDemo || passwordLoading}
          className="btn-secondary"
        >
          {passwordLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          Update Password
        </button>
      </form>

      {/* Project Settings (Demo Mode only — real projects are edited on the Projects page) */}
      {isDemo && activeProject && (
        <form onSubmit={handleProjectSave} className="card-surface space-y-4 p-6">
          <div className="border-b border-[#27272A] pb-3">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Demo Project Settings</h2>
            <p className="text-xs text-[#71717A]">Local mock defaults for {activeProject.name}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Project Name</label>
              <input
                type="text"
                value={projectForm.name}
                onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Environment</label>
              <select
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
            <label className="label-text">API Base URL</label>
            <input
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

      {/* Notification Preferences */}
      <div className="card-surface space-y-4 p-6">
        <div className="border-b border-[#27272A] pb-3">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Notification Preferences</h2>
          <p className="text-xs text-[#71717A]">
            UI preview only — email and Slack delivery are not implemented in this version
          </p>
        </div>

        <div className="space-y-3">
          {[
            ['emailAlerts', 'Email threshold alerts', 'Receive instant email when latency or error rules trigger.'],
            ['slackDigest', 'Slack incident alerts', 'Send formatted error summaries to your Slack channel.'],
            ['regressionWarnings', 'Deployment regressions', 'Notify when a new release slows down any endpoint by >25%.'],
            ['weeklyReport', 'Weekly performance summary', 'Monday digest of top slow endpoints and uptime stats.'],
          ].map(([key, title, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-1">
              <div>
                <p className="text-sm font-medium text-[#FAFAFA]">{title}</p>
                <p className="text-xs text-[#71717A]">{desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifications[key]}
                onClick={() => {
                  setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
                  flashSaved('Notification preference updated locally.');
                }}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                  notifications[key] ? 'bg-[#8B5CF6]' : 'bg-[#27272A]'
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
