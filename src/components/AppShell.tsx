import React, { useEffect, useRef, useState } from 'react';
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
  Monitor,
  Menu,
  X,
  Compass,
  Bell,
  WifiOff,
  User,
  Edit3,
  Shield,
  HelpCircle,
  LogOut,
  ChevronDown,
  Layers,
  Bookmark,
  PlayCircle,
  CheckCircle2,
} from 'lucide-react';
import { NavPage, ThemePreference } from '../types/neet';
import { useApp } from '../context/AppContext';
import { toLocalDateStr } from '../utils/calculations';
import { useBackDismiss } from '../hooks/useBackDismiss';

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage, sectionId?: string) => void;
  onEditProfile: () => void;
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
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'exam-sim', label: 'Exam Simulator', icon: PlayCircle },
  { id: 'tests', label: 'Tests', icon: ClipboardCheck },
  { id: 'mistakes', label: 'Mistake Notebook', icon: AlertCircle },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'resources', label: 'Resources', icon: FolderOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const EXTRA_TITLES: Partial<Record<NavPage, string>> = {
  profile: 'My Profile',
  privacy: 'Privacy & Data Security',
  help: 'Help & Support',
};

export function AppShell({ activePage, onNavigate, onEditProfile, children }: AppShellProps) {
  const {
    profile,
    resolvedTheme,
    setThemePreference,
    toggleTheme,
    mode,
    isOnline,
    revisions,
    tasks,
    sessions,
    notifPrefs,
    notificationPermission,
    enableBrowserPushNotifications,
    pendingSyncCount,
    lastSyncNotice,
    clearLastSyncNotice,
    signOutWorkspace,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const headerActionsRef = useRef<HTMLDivElement | null>(null);

  useBackDismiss(
    drawerOpen || notifOpen || profileMenuOpen || confirmSignOut,
    () => {
      setDrawerOpen(false);
      setNotifOpen(false);
      setProfileMenuOpen(false);
      setConfirmSignOut(false);
    }
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerActionsRef.current && !headerActionsRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileMenuOpen(false);
        setDrawerOpen(false);
        setConfirmSignOut(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const todayStr = toLocalDateStr();
  const overdueRevisions = revisions.filter((r) => r.status === 'pending' && r.scheduledDate <= todayStr);
  const pendingToday = tasks.filter((t) => t.date === todayStr && !t.completed && !t.isBacklog);
  const backlogCount = tasks.filter((t) => !t.completed && t.isBacklog).length;
  const upcomingTests = tasks
    .filter((t) => t.taskType === 'Give chapter test' && !t.completed && t.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));
  const todayMinutes = sessions
    .filter((s) => s.date === todayStr)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const goalMinutes = Math.round(profile.dailyStudyGoalHours * 60);

  const reminders: Array<{ title: string; detail: string; page: NavPage }> = [];
  if (profile.notificationsEnabled) {
    if (notifPrefs.revisions && overdueRevisions.length > 0) {
      reminders.push({
        title: `${overdueRevisions.length} revision(s) due`,
        detail: `${overdueRevisions[0].chapterName} (Day ${overdueRevisions[0].intervalDay})`,
        page: 'revision',
      });
    }
    if (notifPrefs.pendingTasks && pendingToday.length > 0) {
      reminders.push({
        title: `${pendingToday.length} task(s) left today`,
        detail: `Next: ${pendingToday[0].chapterName}`,
        page: 'my-day',
      });
    }
    if (notifPrefs.upcomingTests && upcomingTests.length > 0) {
      reminders.push({
        title: `${upcomingTests.length} upcoming chapter test(s)`,
        detail: `${upcomingTests[0].chapterName} (${upcomingTests[0].date === todayStr ? 'Today' : upcomingTests[0].date})`,
        page: 'tests',
      });
    }
    if (notifPrefs.unfinishedPlans && backlogCount > 0) {
      reminders.push({
        title: `${backlogCount} backlog task(s) pending`,
        detail: 'Open My Day to reschedule into upcoming slots.',
        page: 'my-day',
      });
    }
    if (notifPrefs.dailyGoal && todayMinutes < goalMinutes) {
      reminders.push({
        title: 'Daily study goal in progress',
        detail: `${Math.round((todayMinutes / 60) * 10) / 10}h / ${profile.dailyStudyGoalHours}h logged today.`,
        page: 'focus',
      });
    }
  }

  const handleNav = (page: NavPage, sectionId?: string) => {
    onNavigate(page, sectionId);
    setDrawerOpen(false);
    setNotifOpen(false);
    setProfileMenuOpen(false);
  };

  const currentTitle =
    EXTRA_TITLES[activePage] ||
    [...PRIMARY_TABS, ...SECONDARY_TABS].find((t) => t.id === activePage)?.label ||
    'Home';

  const initials = (profile.displayName || profile.fullName || 'NA')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0B1526] text-[#253247] dark:text-[#EBF1F8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#132033] border-r border-[#DCE5F0] dark:border-[#243752] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#E5ECF4] dark:border-[#243752]">
          <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 shadow-sm">
            <img src="/Neet-1.0/icons/neet-tracker-logo-v2-0-1.png" alt="NEET TRACKER logo" width={192} height={192} decoding="async" fetchPriority="high" className="w-full h-full object-cover" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-[#23395B] dark:text-white whitespace-nowrap">
            NEET TRACKER
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
          <div>
            <p className="px-3 mb-2 text-xs font-medium text-[#788397] dark:text-[#93A4BC]">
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
                        ? 'bg-[#23395B] text-white dark:bg-[#548B70] dark:text-white shadow-xs'
                        : 'text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]'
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
            <p className="px-3 mb-2 text-xs font-medium text-[#788397] dark:text-[#93A4BC]">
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
                        ? 'bg-[#23395B] text-white dark:bg-[#548B70] dark:text-white shadow-xs'
                        : 'text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]'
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

        <div className="p-4 border-t border-[#E5ECF4] dark:border-[#243752]">
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="w-full flex items-center gap-2.5 text-left p-2 rounded-xl hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45] transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-[#EEF4FA] dark:bg-[#1D314F] text-[#23395B] dark:text-white flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
              {profile.photoURL ? (
                <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#23395B] dark:text-white truncate">
                {profile.displayName}
              </p>
              <p className="text-[11px] text-[#788397] dark:text-[#93A4BC] truncate">
                {profile.prepClass} · {mode === 'firebase' ? 'Cloud Sync' : mode === 'demo' ? 'Demo' : 'Local'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 dark:bg-[#132033]/95 backdrop-blur-md border-b border-[#DCE5F0] dark:border-[#243752] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open more study tools"
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-[#23395B] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base lg:text-lg font-bold text-[#23395B] dark:text-white truncate">
              {currentTitle}
            </h1>
            {!isOnline && (
              <span
                data-testid="offline-indicator"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap"
              >
                <WifiOff className="w-3.5 h-3.5" />
                Offline{pendingSyncCount > 0 ? ` · ${pendingSyncCount} queued` : ' · Cached tools ready'}
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <span className="text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] whitespace-nowrap">
                Syncing {pendingSyncCount}...
              </span>
            )}
          </div>

          <div ref={headerActionsRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              aria-label="Toggle reminders"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5276A7] dark:text-[#9BB4D8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45] relative"
            >
              <Bell className="w-4 h-4" />
              {reminders.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[9px] font-mono font-bold text-[#548B70] dark:text-[#7CC09D]">
                  {reminders.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5276A7] dark:text-[#9BB4D8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('focus')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Timer className="w-3.5 h-3.5" />
              Start Focus
            </button>

            {/* Top-Right Profile Avatar Button */}
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="Open student profile menu"
              aria-expanded={profileMenuOpen}
              className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl border border-[#DCE5F0] dark:border-[#293E5C] bg-[#EEF4FA]/60 dark:bg-[#192A44] hover:bg-[#EEF4FA] dark:hover:bg-[#203556] transition-colors min-h-[40px]"
            >
              <div className="w-7 h-7 rounded-lg bg-[#23395B] dark:bg-[#548B70] text-white flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                {profile.photoURL ? (
                  <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <span className="hidden md:inline text-xs font-semibold text-[#23395B] dark:text-white max-w-[110px] truncate">
                {profile.displayName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#788397] dark:text-[#93A4BC]" />
            </button>

            {/* Notifications Popover */}
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl shadow-lg p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#23395B] dark:text-white">
                    Study Reminders
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNav('settings', 'notifications-settings')}
                    className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
                  >
                    Preferences
                  </button>
                </div>
                {reminders.length === 0 ? (
                  <p className="text-xs text-[#788397] dark:text-[#93A4BC] py-2">
                    {profile.notificationsEnabled
                      ? 'All caught up for your active notification preferences.'
                      : 'Reminders are turned off in Notification Settings.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {reminders.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleNav(r.page)}
                        className="w-full text-left p-2.5 rounded-xl bg-[#EEF4FA]/70 dark:bg-[#1A2B45] hover:bg-[#EEF4FA] dark:hover:bg-[#223756] transition-colors"
                      >
                        <p className="text-xs font-semibold text-[#23395B] dark:text-white">{r.title}</p>
                        <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-0.5">{r.detail}</p>
                      </button>
                    ))}
                  </div>
                )}
                {notificationPermission !== 'unsupported' &&
                  notificationPermission !== 'denied' &&
                  (!notifPrefs.browserPushEnabled || notificationPermission !== 'granted') && (
                    <div className="pt-2 border-t border-[#E6EEF6] dark:border-[#243752]">
                      <button
                        type="button"
                        onClick={() => void enableBrowserPushNotifications()}
                        className="w-full py-2 px-3 rounded-xl bg-[#E7F3EC] dark:bg-[#152B22] text-[#2E5C47] dark:text-[#8FD3AE] text-xs font-semibold hover:brightness-95 transition-all"
                      >
                        Enable device push alerts
                      </button>
                    </div>
                  )}
              </div>
            )}

            {/* Profile Avatar Menu Popover */}
            {profileMenuOpen && (
              <div
                role="menu"
                aria-label="Student account menu"
                className="absolute right-0 top-12 w-72 bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl shadow-xl p-2 space-y-1 z-50"
              >
                <div className="px-3 py-2.5 border-b border-[#EEF3F9] dark:border-[#243752]">
                  <p className="text-sm font-bold text-[#23395B] dark:text-white truncate">
                    {profile.fullName || profile.displayName}
                  </p>
                  <p className="text-xs text-[#788397] dark:text-[#93A4BC] truncate">
                    {profile.email}
                  </p>
                  <p className="text-[11px] font-medium text-[#548B70] dark:text-[#7CC09D] mt-0.5">
                    {profile.prepClass} · Target NEET {profile.targetYear}
                  </p>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleNav('profile')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <User className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF]" />
                  My Profile
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onEditProfile();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <Edit3 className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF]" />
                  Edit Profile
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleNav('settings', 'account-settings')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <Settings className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF]" />
                  Account Settings
                </button>

                {/* Inline Theme Settings Selector (Light / Dark / System Default) */}
                <div className="px-3 py-2 space-y-1.5 border-y border-[#EEF3F9] dark:border-[#243752]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#788397] dark:text-[#93A4BC]">
                      Theme Settings
                    </span>
                    <button
                      type="button"
                      onClick={() => handleNav('settings', 'theme-settings')}
                      className="text-[11px] text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                    >
                      All Settings
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF4FA] dark:bg-[#0E1B2E]">
                    {(
                      [
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: Monitor },
                      ] as Array<{ id: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }>
                    ).map((t) => {
                      const TIcon = t.icon;
                      const active = profile.theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemePreference(t.id)}
                          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                              : 'text-[#5276A7] dark:text-[#93A4BC] hover:text-[#23395B] dark:hover:text-white'
                          }`}
                        >
                          <TIcon className="w-3 h-3" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleNav('settings', 'notifications-settings')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <Bell className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF]" />
                  Notification Settings
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleNav('privacy')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <Shield className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
                  Privacy
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleNav('help')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#253247] dark:text-[#EBF1F8] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
                >
                  <HelpCircle className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
                  Help and Support
                </button>

                <div className="pt-1 border-t border-[#EEF3F9] dark:border-[#243752]">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setConfirmSignOut(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {lastSyncNotice && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#E7F3EC] dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39] flex items-center justify-between gap-3 text-xs text-[#2E5C47] dark:text-[#7CC09D]">
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {lastSyncNotice}
              </span>
              <button
                type="button"
                onClick={clearLastSyncNotice}
                aria-label="Dismiss sync notice"
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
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
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-[#132033] h-full flex flex-col border-r border-[#DCE5F0] dark:border-[#243752] z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#E5ECF4] dark:border-[#243752]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 shadow-sm">
                  <img src="/Neet-1.0/icons/neet-tracker-logo-v2-0-1.png" alt="NEET TRACKER logo" width={192} height={192} decoding="async" fetchPriority="high" className="w-full h-full object-cover" />
                </div>
                <span className="font-display font-bold text-sm text-[#23395B] dark:text-white">
                  NEET TRACKER
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#788397] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <p className="px-3 py-1.5 text-xs font-medium text-[#788397] dark:text-[#93A4BC]">
                Study Tools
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
                        ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                        : 'text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-[#E5ECF4] dark:border-[#243752] text-xs text-[#788397] dark:text-[#93A4BC]">
              {profile.displayName} · {profile.prepClass} · NEET {profile.targetYear}
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      {confirmSignOut && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <div className="space-y-1.5">
              <h2 id="signout-modal-title" className="font-display text-lg font-bold text-[#23395B] dark:text-white">
                Sign out of NEET TRACKER?
              </h2>
              <p className="text-xs text-[#788397] dark:text-[#93A4BC] leading-relaxed">
                {mode === 'firebase'
                  ? 'Your study progress and profile remain safely stored in Firebase. You can sign back in anytime.'
                  : 'You will return to the welcome screen where you can sign in or re-open your workspace.'}
              </p>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSignOut(false)}
                className="px-4 py-2 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] text-xs font-semibold text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmSignOut(false);
                  await signOutWorkspace();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#132033]/95 backdrop-blur-md border-t border-[#DCE5F0] dark:border-[#243752] pb-safe"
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
                    ? 'text-[#23395B] dark:text-[#7CC09D] font-semibold'
                    : 'text-[#788397] dark:text-[#93A4BC]'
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
