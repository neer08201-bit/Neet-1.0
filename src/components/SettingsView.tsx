import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Cloud,
  Download,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  Send,
  Sun,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ThemePreference } from '../types/neet';
import { BackupValidationPreview, validateBackupPayload } from '../utils/validation';
import { useBackDismiss } from '../hooks/useBackDismiss';

interface SettingsViewProps {
  onEditProfile?: () => void;
}

export function SettingsView({ onEditProfile }: SettingsViewProps) {
  const {
    mode,
    firebaseUser,
    profile,
    notifPrefs,
    setNotifPrefs,
    notificationPermission,
    swReady,
    enableBrowserPushNotifications,
    sendTestPushNotification,
    updateProfile,
    setThemePreference,
    signInWithGoogle,
    signOutWorkspace,
    resetDemoWorkspace,
    exportBackupJson,
    importBackupJson,
  } = useApp();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [prepStartDate, setPrepStartDate] = useState(profile.prepStartDate);
  const [targetYear, setTargetYear] = useState(String(profile.targetYear));
  const [dailyGoal, setDailyGoal] = useState(String(profile.dailyStudyGoalHours));
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile.weeklyStudyGoalHours));
  const [prefSession, setPrefSession] = useState(String(profile.preferredSessionMinutes));
  const [pomoFocus, setPomoFocus] = useState(String(profile.pomodoroFocusMinutes));
  const [pomoShort, setPomoShort] = useState(String(profile.pomodoroShortBreakMinutes));
  const [pomoLong, setPomoLong] = useState(String(profile.pomodoroLongBreakMinutes));
  const [intervalsText, setIntervalsText] = useState(profile.revisionIntervals.join(', '));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    rawText: string;
    fileName: string;
    preview: BackupValidationPreview;
  } | null>(null);
  useBackDismiss(Boolean(pendingBackup), () => setPendingBackup(null));
  const [restoringBackup, setRestoringBackup] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setPrepStartDate(profile.prepStartDate);
    setTargetYear(String(profile.targetYear));
    setDailyGoal(String(profile.dailyStudyGoalHours));
    setWeeklyGoal(String(profile.weeklyStudyGoalHours));
    setPrefSession(String(profile.preferredSessionMinutes));
    setPomoFocus(String(profile.pomodoroFocusMinutes));
    setPomoShort(String(profile.pomodoroShortBreakMinutes));
    setPomoLong(String(profile.pomodoroLongBreakMinutes));
    setIntervalsText(profile.revisionIntervals.join(', '));
  }, [profile]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedIntervals = intervalsText
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 365);

    await updateProfile({
      displayName,
      prepStartDate,
      targetYear: Number(targetYear) || 2027,
      dailyStudyGoalHours: Number(dailyGoal) || 8,
      weeklyStudyGoalHours: Number(weeklyGoal) || 52,
      preferredSessionMinutes: Number(prefSession) || 50,
      pomodoroFocusMinutes: Number(pomoFocus) || 50,
      pomodoroShortBreakMinutes: Number(pomoShort) || 10,
      pomodoroLongBreakMinutes: Number(pomoLong) || 25,
      revisionIntervals: parsedIntervals.length > 0 ? parsedIntervals : [1, 3, 7, 14, 30],
    });
    setSavedMsg('Settings saved successfully.');
    setTimeout(() => setSavedMsg(null), 3500);
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neet-compass-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImportError(null);
      const text = await file.text();
      const preview = validateBackupPayload(text);
      setPendingBackup({
        rawText: text,
        fileName: file.name,
        preview,
      });
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to read backup file.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setRestoringBackup(true);
    try {
      setImportError(null);
      await importBackupJson(pendingBackup.rawText);
      setPendingBackup(null);
      setSavedMsg('Backup validated and restored successfully.');
      setTimeout(() => setSavedMsg(null), 4000);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to restore backup file.');
      setPendingBackup(null);
    } finally {
      setRestoringBackup(false);
    }
  };

  const themeOptions: Array<{ id: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'light', label: 'Light Mode', icon: Sun },
    { id: 'dark', label: 'Dark Mode', icon: Moon },
    { id: 'system', label: 'System Default', icon: Monitor },
  ];

  const isPasswordProvider = firebaseUser?.providerData.some((p) => p.providerId === 'password');

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account & Sync Mode */}
      <section
        id="account-settings"
        className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
            Student Account & Sync
          </h2>
          <p className="text-xs text-[#788397] dark:text-slate-400">
            {mode === 'firebase'
              ? `Signed in via ${isPasswordProvider ? 'Email & Password' : 'Google'} (${profile.email || firebaseUser?.email || 'Firebase'}) · Private Firestore cloud sync enabled`
              : mode === 'demo'
                ? 'Active Mode: Demo Account (isolated sample data)'
                : 'Active Mode: Local Private Workspace (saved in this browser)'}
          </p>
          {mode === 'firebase' && firebaseUser && (
            <p className="text-[11px] text-[#548B70] dark:text-[#7CC09D]">
              {firebaseUser.emailVerified ? 'Email verified' : 'Email verification pending — check inbox or Privacy settings'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#253247] dark:text-slate-200 hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#5276A7] dark:text-[#7CC09D]" />
              Edit Student Profile
            </button>
          )}
          {mode !== 'firebase' && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium"
            >
              <Cloud className="w-4 h-4" />
              Connect Google Sync
            </button>
          )}
          {mode === 'demo' && (
            <button
              type="button"
              onClick={resetDemoWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={signOutWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#253247] dark:text-slate-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch Account
          </button>
        </div>
      </section>

      {/* Profile, Goals, Pomodoro & Revision Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Preparation Goals & Timer Preferences
          </h3>
          {savedMsg && <span className="text-xs font-medium text-[#548B70] dark:text-[#7CC09D]">{savedMsg}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Preparation Start Date
            </label>
            <input
              type="date"
              value={prepStartDate}
              onChange={(e) => setPrepStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Target NEET Year
            </label>
            <input
              type="number"
              min="2025"
              max="2035"
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Daily Study Goal (hours)
            </label>
            <input
              type="number"
              min="1"
              max="16"
              step="0.5"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Weekly Study Goal (hours)
            </label>
            <input
              type="number"
              min="5"
              max="112"
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Preferred Session (minutes)
            </label>
            <input
              type="number"
              min="15"
              max="180"
              value={prefSession}
              onChange={(e) => setPrefSession(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Pomodoro Focus (min)
            </label>
            <input
              type="number"
              min="15"
              max="120"
              value={pomoFocus}
              onChange={(e) => setPomoFocus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Short Break (min)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={pomoShort}
              onChange={(e) => setPomoShort(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Long Break (min)
            </label>
            <input
              type="number"
              min="5"
              max="60"
              value={pomoLong}
              onChange={(e) => setPomoLong(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Spaced Revision Intervals (comma-separated days)
            </label>
            <input
              type="text"
              value={intervalsText}
              onChange={(e) => setIntervalsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
            />
          </div>
          <div id="theme-settings">
            <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
              Theme Appearance
            </label>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl w-fit">
              {themeOptions.map((th) => {
                const Icon = th.icon;
                const active = profile.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => void setThemePreference(th.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#132033] text-[#23395B] dark:text-white shadow-xs'
                        : 'text-[#788397] dark:text-slate-400 hover:text-[#253247] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {th.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
        >
          <Save className="w-4 h-4" />
          Save Preferences
        </button>
      </form>

      {/* Notification Preferences & Push Notifications Add-On */}
      <section
        id="notifications-settings"
        className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
              Reminders & Push Notifications
            </h3>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              Manage in-app study reminders and browser/Service Worker push alerts
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(e) => updateProfile({ notificationsEnabled: e.target.checked })}
              className="w-4 h-4 rounded text-[#548B70]"
            />
            Enable Reminders
          </label>
        </div>

        {/* Browser Push Add-On Panel */}
        <div className="p-4 rounded-xl bg-[#EEF4FA]/70 dark:bg-[#162740] border border-[#D4E2F1] dark:border-[#294063] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#23395B] dark:text-[#7CC09D]" />
                <span className="text-sm font-semibold text-[#23395B] dark:text-white">
                  Device Push Notifications Add-On
                </span>
                {notificationPermission === 'granted' && notifPrefs.browserPushEnabled && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#548B70] dark:text-[#7CC09D]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5276A7] dark:text-[#9AB3D5]">
                {notificationPermission === 'unsupported'
                  ? 'Browser notifications are not supported in this browser.'
                  : notificationPermission === 'denied'
                    ? 'Notifications are blocked in your browser site settings. Allow notifications in browser settings to enable alerts.'
                    : notificationPermission === 'granted'
                      ? `Browser permission granted${swReady ? ' · Service Worker active' : ''}. Works without any server private key.`
                      : 'Receive Focus Timer completion alerts and daily NEET revision reminders directly on this device.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {notificationPermission === 'granted' ? (
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#132033] border border-[#CFE0F2] dark:border-[#2C4467] text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifPrefs.browserPushEnabled}
                    disabled={!profile.notificationsEnabled}
                    onChange={(e) =>
                      setNotifPrefs({ ...notifPrefs, browserPushEnabled: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-[#548B70]"
                  />
                  Browser Alerts On
                </label>
              ) : (
                <button
                  type="button"
                  disabled={notificationPermission === 'unsupported'}
                  onClick={async () => {
                    const perm = await enableBrowserPushNotifications();
                    if (perm === 'granted') {
                      setPushFeedback('Push notifications enabled on this device.');
                    } else if (perm === 'denied') {
                      setPushFeedback(
                        'Notifications are blocked by your browser. Click the lock/site-info icon in the address bar and allow Notifications, or open in a standalone tab.'
                      );
                    } else {
                      setPushFeedback('Notification prompt was dismissed.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold disabled:opacity-50"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Enable Push Notifications
                </button>
              )}

              <button
                type="button"
                disabled={notificationPermission === 'unsupported'}
                onClick={async () => {
                  const ok = await sendTestPushNotification();
                  setPushFeedback(
                    ok
                      ? 'Test notification sent. Check your system notification tray.'
                      : 'Browser permission is not granted yet — allow notifications in your browser site settings (or open outside an iframe) and try again.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CFE0F2] dark:border-[#2C4467] bg-white dark:bg-[#132033] text-xs font-medium text-[#23395B] dark:text-[#EBF1F8] hover:bg-[#F5F9FD] dark:hover:bg-[#1C304D] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Send Test Notification
              </button>
            </div>
          </div>

          {pushFeedback && (
            <p className="text-xs text-[#2E5C47] dark:text-[#8FD3AE]">{pushFeedback}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#D4E2F1] dark:border-[#294063]">
            <label className="flex items-center gap-2.5 text-xs text-[#253247] dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notifPrefs.focusTimerAlerts}
                disabled={!profile.notificationsEnabled}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, focusTimerAlerts: e.target.checked })
                }
                className="w-4 h-4 rounded text-[#548B70]"
              />
              Focus timer &amp; break completion push alerts
            </label>

            <div className="flex items-center gap-2.5">
              <label
                htmlFor="daily-reminder-time"
                className="text-xs text-[#253247] dark:text-slate-300 whitespace-nowrap"
              >
                Daily check-in time:
              </label>
              <input
                id="daily-reminder-time"
                type="time"
                value={notifPrefs.dailyReminderTime}
                disabled={!profile.notificationsEnabled}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, dailyReminderTime: e.target.value })
                }
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-[#20324D]">
          {[
            { key: 'dailyGoal' as const, label: 'Daily study-hour goal reminders' },
            { key: 'revisions' as const, label: 'Upcoming & overdue revision alerts' },
            { key: 'pendingTasks' as const, label: 'Pending daily tasks' },
            { key: 'upcomingTests' as const, label: 'Upcoming test reminders' },
            { key: 'unfinishedPlans' as const, label: 'Unfinished daily plan / backlog alerts' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2.5 text-xs text-[#253247] dark:text-slate-300 cursor-pointer py-1"
            >
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                disabled={!profile.notificationsEnabled}
                onChange={(e) => setNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked })}
                className="w-4 h-4 rounded text-[#548B70]"
              />
              {item.label}
            </label>
          ))}
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Data Export, Backup & Restore
          </h3>
          <p className="text-xs text-[#788397] dark:text-slate-400">
            Download a complete JSON snapshot of your syllabus, tasks, timer sessions, tests, mistakes, and resources.
          </p>
        </div>
        {importError && <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium cursor-pointer hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]">
            <Upload className="w-4 h-4" />
            Restore from JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </section>

      {/* Restore Backup Confirmation Modal */}
      {pendingBackup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-confirm-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <h3
                  id="restore-confirm-title"
                  className="font-display text-base font-bold text-[#23395B] dark:text-white"
                >
                  Confirm Backup Restore
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                aria-label="Cancel backup restore"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B2C44]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#788397] dark:text-slate-300 leading-relaxed">
              Restoring <span className="font-semibold text-[#253247] dark:text-white">{pendingBackup.fileName}</span> will overwrite your current study records, flashcards, bookmarks, and dashboard settings.
            </p>

            <div className="p-3.5 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200 dark:border-[#243958] grid grid-cols-2 gap-2 text-xs">
              <span>Syllabus chapters: <strong>{pendingBackup.preview.chaptersCount}</strong></span>
              <span>Tasks: <strong>{pendingBackup.preview.tasksCount}</strong></span>
              <span>Focus sessions: <strong>{pendingBackup.preview.sessionsCount}</strong></span>
              <span>Test records: <strong>{pendingBackup.preview.testsCount}</strong></span>
              <span>Mistakes: <strong>{pendingBackup.preview.mistakesCount}</strong></span>
              <span>Resources: <strong>{pendingBackup.preview.resourcesCount}</strong></span>
              <span>Flashcards: <strong>{pendingBackup.preview.flashcardsCount}</strong></span>
              <span>Bookmarks: <strong>{pendingBackup.preview.bookmarksCount}</strong></span>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={restoringBackup}
                onClick={() => setPendingBackup(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoringBackup}
                onClick={handleConfirmRestore}
                className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold disabled:opacity-60"
              >
                {restoringBackup ? 'Restoring...' : 'Confirm & Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
