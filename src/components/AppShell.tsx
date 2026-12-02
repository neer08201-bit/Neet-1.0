import React, { useState } from 'react';
import {
  Home,
  BookOpen,
  CheckSquare,
  Timer,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  AlertCircle,
  RotateCcw,
  FolderOpen,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Compass,
  Bell,
  WifiOff,
} from 'lucide-react';
import { NavPage } from '../types/neet';
import { useApp } from '../context/AppContext';
import { toLocalDateStr } from '../utils/calculations';

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  children: React.ReactNode;
}

const PRIMARY_TABS: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'my-day', label: 'My Day', icon: CheckSquare },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
];

const SECONDARY_TABS: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'planner', label: 'Planner', icon: CalendarDays },
  { id: 'revision', label: 'Revision', icon: RotateCcw },
  { id: 'tests', label: 'Tests', icon: ClipboardCheck },
  { id: 'mistakes', label: 'Mistake Notebook', icon: AlertCircle },
  { id: 'resources', label: 'Resources', icon: FolderOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({ activePage, onNavigate, children }: AppShellProps) {
  const { profile, toggleTheme, mode, isOnline, revisions, tasks, sessions } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const todayStr = toLocalDateStr();
  const overdueRevisions = revisions.filter((r) => r.status === 'pending' && r.scheduledDate <= todayStr);
  const pendingToday = tasks.filter((t) => t.date === todayStr && !t.completed);
  const backlogCount = tasks.filter((t) => !t.completed && t.isBacklog).length;
  const todayMinutes = sessions
    .filter((s) => s.date === todayStr)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const goalMinutes = Math.round(profile.dailyStudyGoalHours * 60);

  const reminders: Array<{ title: string; detail: string; page: NavPage }> = [];
  if (profile.notificationsEnabled) {
    if (overdueRevisions.length > 0) {
      reminders.push({
        title: `${overdueRevisions.length} revision(s) due`,
        detail: `${overdueRevisions[0].chapterName} (Day ${overdueRevisions[0].intervalDay})`,
        page: 'revision',
      });
    }
    if (pendingToday.length > 0) {
      reminders.push({
        title: `${pendingToday.length} task(s) left today`,
        detail: `Next: ${pendingToday[0].chapterName}`,
        page: 'my-day',
      });
    }
    if (backlogCount > 0) {
      reminders.push({
        title: `${backlogCount} backlog task(s) pending`,
        detail: 'Open My Day to reschedule into upcoming slots.',
        page: 'my-day',
      });
    }
    if (todayMinutes < goalMinutes) {
      reminders.push({
        title: `Daily study goal in progress`,
        detail: `${Math.round((todayMinutes / 60) * 10) / 10}h / ${profile.dailyStudyGoalHours}h logged today.`,
        page: 'focus',
      });
    }
  }

  const handleNav = (page: NavPage) => {
    onNavigate(page);
    setDrawerOpen(false);
    setNotifOpen(false);
  };

  const currentTitle =
    [...PRIMARY_TABS, ...SECONDARY_TABS].find((t) => t.id === activePage)?.label || 'Home';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-[#0F2744] dark:bg-emerald-600 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-[#0F2744] dark:text-white whitespace-nowrap">
            NEET Compass
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              Core Workspace
            </p>
            <div className="space-y-1">
              {PRIMARY_TABS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0F2744] text-white dark:bg-emerald-600 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              Study Tools
            </p>
            <div className="space-y-1">
              {SECONDARY_TABS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0F2744] text-white dark:bg-emerald-600 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {profile.displayName} · {mode === 'firebase' ? 'Cloud Sync' : mode === 'demo' ? 'Demo Mode' : 'Local Offline'}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Top Bar (48px mobile / 64px desktop) */}
        <header className="sticky top-0 z-20 h-12 lg:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open more study tools"
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base lg:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentTitle}
            </h1>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Toggle reminders"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
            >
              <Bell className="w-4 h-4" />
              {reminders.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[9px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {reminders.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={profile.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {profile.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('focus')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Timer className="w-3.5 h-3.5" />
              Start Focus
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Study Reminders
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNav('settings')}
                    className="text-xs text-[#1E3A5F] dark:text-emerald-400 hover:underline"
                  >
                    Preferences
                  </button>
                </div>
                {reminders.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    {profile.notificationsEnabled
                      ? 'All caught up for today.'
                      : 'Reminders are turned off in Settings.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {reminders.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleNav(r.page)}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{r.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{r.detail}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Secondary Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#0F2744] dark:bg-emerald-600 flex items-center justify-center">
                  <Compass className="w-4 h-4 text-white" />
                </div>
                <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  NEET Compass
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <p className="px-3 py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                Secondary Pages
              </p>
              {SECONDARY_TABS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0F2744] text-white dark:bg-emerald-600'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              {profile.displayName} · Target NEET {profile.targetYear}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (5 Tabs, <= 60px height) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#0F2744] dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
