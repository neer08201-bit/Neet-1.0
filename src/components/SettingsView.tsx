import React, { useState } from 'react';
import { Cloud, Download, LogOut, RotateCcw, Save, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsView() {
  const {
    mode,
    profile,
    notifPrefs,
    setNotifPrefs,
    updateProfile,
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
    if (!file) return;
    try {
      setImportError(null);
      const text = await file.text();
      await importBackupJson(text);
      setSavedMsg('Backup restored successfully.');
      setTimeout(() => setSavedMsg(null), 4000);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import backup file.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account & Sync Mode */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Student Account & Sync
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {mode === 'firebase'
              ? `Signed in via Google (${profile.email}) · Private Firestore cloud sync enabled`
              : mode === 'demo'
                ? 'Active Mode: Demo Account (isolated sample data)'
                : 'Active Mode: Local Private Workspace (saved in this browser)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'firebase' && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium"
            >
              <Cloud className="w-4 h-4" />
              Connect Google Sync
            </button>
          )}
          {mode === 'demo' && (
            <button
              type="button"
              onClick={resetDemoWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={signOutWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch Account
          </button>
        </div>
      </section>

      {/* Profile, Goals, Pomodoro & Revision Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Preparation Profile & Timer Preferences
          </h3>
          {savedMsg && <span className="text-xs text-emerald-700 dark:text-emerald-400">{savedMsg}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Student Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Preparation Start Date
            </label>
            <input
              type="date"
              value={prepStartDate}
              onChange={(e) => setPrepStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Target NEET Year
            </label>
            <input
              type="number"
              min="2025"
              max="2035"
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Daily Study Goal (hours)
            </label>
            <input
              type="number"
              min="1"
              max="16"
              step="0.5"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Weekly Study Goal (hours)
            </label>
            <input
              type="number"
              min="5"
              max="112"
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Preferred Session (minutes)
            </label>
            <input
              type="number"
              min="15"
              max="180"
              value={prefSession}
              onChange={(e) => setPrefSession(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Pomodoro Focus (min)
            </label>
            <input
              type="number"
              min="15"
              max="120"
              value={pomoFocus}
              onChange={(e) => setPomoFocus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Short Break (min)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={pomoShort}
              onChange={(e) => setPomoShort(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Long Break (min)
            </label>
            <input
              type="number"
              min="5"
              max="60"
              value={pomoLong}
              onChange={(e) => setPomoLong(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Spaced Revision Intervals (comma-separated days)
            </label>
            <input
              type="text"
              value={intervalsText}
              onChange={(e) => setIntervalsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Theme</label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
              {(['light', 'dark'] as const).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => updateProfile({ theme: th })}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    profile.theme === th
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {th} Mode
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-sm font-medium"
        >
          <Save className="w-4 h-4" />
          Save Preferences
        </button>
      </form>

      {/* Notification Preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Reminders & Notifications
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Control in-app reminders shown in the top notification menu
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(e) => updateProfile({ notificationsEnabled: e.target.checked })}
              className="w-4 h-4 rounded text-emerald-600"
            />
            Enable Reminders
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {[
            { key: 'dailyGoal' as const, label: 'Daily study-hour goal reminders' },
            { key: 'revisions' as const, label: 'Upcoming & overdue revision alerts' },
            { key: 'pendingTasks' as const, label: 'Pending daily tasks' },
            { key: 'upcomingTests' as const, label: 'Upcoming test reminders' },
            { key: 'unfinishedPlans' as const, label: 'Unfinished daily plan / backlog alerts' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1"
            >
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                disabled={!profile.notificationsEnabled}
                onChange={(e) => setNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
              {item.label}
            </label>
          ))}
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Data Export, Backup & Restore
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Download a complete JSON snapshot of your syllabus, tasks, timer sessions, tests, mistakes, and resources.
          </p>
        </div>
        {importError && <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
            <Upload className="w-4 h-4" />
            Restore from JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </section>
    </div>
  );
}
