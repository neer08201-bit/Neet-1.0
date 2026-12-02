import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  AlertCircle,
  RotateCcw,
  FolderOpen,
  Timer,
} from 'lucide-react';
import { ClassLevel, NavPage } from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  addDays,
  calculateStudyStreak,
  calculateSyllabusProgress,
  daysBetween,
  formatMinutesCompact,
  toLocalDateStr,
} from '../utils/calculations';
import { ProgressRing, SimpleBarChart } from './Charts';

interface HomeDashboardProps {
  onNavigate: (page: NavPage) => void;
  onOpenClassSyllabus: (classLevel: ClassLevel) => void;
}

export function HomeDashboard({ onNavigate, onOpenClassSyllabus }: HomeDashboardProps) {
  const { profile, chapters, tasks, sessions, revisions, tests } = useApp();
  const todayStr = toLocalDateStr();

  const prepDay = Math.max(1, daysBetween(profile.prepStartDate, todayStr) + 1);
  const overall = calculateSyllabusProgress(chapters);
  const class11 = calculateSyllabusProgress(chapters, { classLevel: '11' });
  const class12 = calculateSyllabusProgress(chapters, { classLevel: '12' });

  const totalMinutes = sessions.reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const todayMinutes = sessions
    .filter((s) => s.date === todayStr)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);

  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const todayTaskPct = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;

  const streak = calculateStudyStreak(sessions, todayStr);

  const upcomingRevisions = revisions
    .filter((r) => r.status === 'pending' && r.scheduledDate >= todayStr)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 4);

  const overdueRevisionsCount = revisions.filter(
    (r) => r.status === 'pending' && r.scheduledDate < todayStr
  ).length;

  const upcomingTestTasks = tasks
    .filter((t) => t.taskType === 'Give chapter test' && !t.completed && t.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 2);

  const recentTests = tests
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, Math.max(1, 3 - upcomingTestTasks.length));

  // Weekly study graph (last 7 days)
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const dStr = addDays(todayStr, i - 6);
    const dt = new Date(`${dStr}T00:00:00`);
    const dayLabel = dt.toLocaleDateString('en-US', { weekday: 'short' });
    const mins = sessions
      .filter((s) => s.date === dStr)
      .reduce((acc, s) => acc + s.durationSeconds / 60, 0);
    return {
      label: dayLabel,
      value: Number((mins / 60).toFixed(1)),
    };
  });

  return (
    <div className="space-y-6">
      {/* Welcome & Key Focus Banner */}
      <section className="bg-[#0F2744] text-white rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-xs font-medium text-emerald-300">
            Day {prepDay} of preparation · Target NEET {profile.targetYear}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
            Welcome back, {profile.displayName.split(' ')[0]}
          </h2>
          <p className="text-sm text-slate-300">
            {todayTasks.length > 0
              ? `${todayDone} of ${todayTasks.length} tasks completed today · ${formatMinutesCompact(todayMinutes)} studied so far.`
              : `No tasks planned for today yet. Build your daily plan or start a focus block.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('my-day')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            Open My Day
          </button>
          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-2"
          >
            <Timer className="w-4 h-4" />
            Focus Timer
          </button>
        </div>
      </section>

      {/* Primary KPI Summary Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Syllabus</p>
            <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {overall.completionPct}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {overall.completedCount}/{overall.totalCount} done
            </p>
          </div>
          <ProgressRing percentage={overall.completionPct} size={52} strokeWidth={5} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Study</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatMinutesCompact(todayMinutes)}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
            Goal {profile.dailyStudyGoalHours}h/day
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Study Hours</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {(totalMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {sessions.length} logged sessions
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Tasks</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {todayTaskPct}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {todayDone}/{todayTasks.length} completed
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Study Streak</p>
          <div className="flex items-center gap-2 mt-1">
            <Flame className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <p className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {streak}d
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Consecutive active days
          </p>
        </div>
      </section>

      {/* Two Large Class Entry Sections: CLASS 11 & CLASS 12 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {([
          { level: '11' as ClassLevel, title: 'CLASS 11', subtitle: 'Foundation · Physics, Chemistry, Botany & Zoology', stats: class11 },
          { level: '12' as ClassLevel, title: 'CLASS 12', subtitle: 'Board & Core NEET · Physics, Chemistry, Botany & Zoology', stats: class12 },
        ]).map((cls) => (
          <button
            key={cls.level}
            type="button"
            onClick={() => onOpenClassSyllabus(cls.level)}
            className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1E3A5F] dark:hover:border-emerald-500 rounded-2xl p-6 transition-colors group"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#0F2744] dark:text-white tracking-tight">
                  {cls.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{cls.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 text-[#1E3A5F] dark:text-emerald-400 font-medium text-sm shrink-0">
                <span>Open</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                <span>
                  {cls.stats.completedCount} Completed · {cls.stats.inProgressCount} In Progress · {cls.stats.notStartedCount} Not Started
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {cls.stats.completionPct}%
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E3A5F] dark:bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${cls.stats.completionPct}%` }}
                />
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* Chapter Status Strip + Weekly Study Progress Graph */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Study Progress
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hours recorded across the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Full Analytics
            </button>
          </div>
          <SimpleBarChart data={weeklyData} unit="h" goalValue={profile.dailyStudyGoalHours} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Chapter Status Overview
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {overall.totalCount} active NEET-UG chapters across Class 11 & 12
            </p>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
                <p className="text-xl font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                  {overall.completedCount}
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">Completed</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <p className="text-xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {overall.inProgressCount}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">In Progress</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <p className="text-xl font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                  {overall.notStartedCount}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Not Started</p>
              </div>
            </div>
          </div>

          {/* Quick Secondary Tools Grid */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Preparation Tools
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'planner' as NavPage, label: 'Planner', icon: CalendarDays },
                { id: 'revision' as NavPage, label: 'Revision', icon: RotateCcw },
                { id: 'tests' as NavPage, label: 'Tests', icon: ClipboardCheck },
                { id: 'mistakes' as NavPage, label: 'Mistakes', icon: AlertCircle },
                { id: 'resources' as NavPage, label: 'Resources', icon: FolderOpen },
                { id: 'syllabus' as NavPage, label: 'Syllabus', icon: BookOpen },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onNavigate(tool.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-emerald-400 shrink-0" />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Revisions & Recent/Upcoming Tests */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Revision Tasks
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {overdueRevisionsCount > 0
                  ? `${overdueRevisionsCount} overdue · `
                  : ''}
                Spaced-repetition queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revision')}
              className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Manage
            </button>
          </div>
          {upcomingRevisions.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No upcoming revisions scheduled yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('revision')}
                className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline"
              >
                Schedule a chapter revision
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingRevisions.map((rev) => (
                <div key={rev.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {rev.chapterName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {rev.subject} · Day {rev.intervalDay}
                      {rev.topicName ? ` · ${rev.topicName}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {rev.scheduledDate === todayStr ? 'Today' : rev.scheduledDate}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Tests & Upcoming Assessments
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chapter quizzes and full 720-mark mock exams
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tests')}
              className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          {upcomingTestTasks.length === 0 && recentTests.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <ClipboardCheck className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No tests logged yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline"
              >
                Log a chapter test or mock exam
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingTestTasks.map((ut) => (
                <div key={ut.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      Upcoming: {ut.chapterName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {ut.subject} · Scheduled {ut.date === todayStr ? 'Today' : ut.date}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-[#1E3A5F] dark:text-emerald-400 shrink-0">
                    {ut.estimatedMinutes}m
                  </span>
                </div>
              ))}
              {recentTests.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {t.testName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t.testCategory === 'mock' ? 'Full Mock' : t.chapterName} · {t.date}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    {t.marksObtained}/{t.maxMarks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
