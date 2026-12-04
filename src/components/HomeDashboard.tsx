import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  AlertCircle,
  RotateCcw,
  FolderOpen,
  Timer,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Layers,
  Bookmark,
  PlayCircle,
} from 'lucide-react';
import { BroadSubject, ClassLevel, DashboardWidgetId, NavPage } from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  addDays,
  calculateCountdownParts,
  calculateStudyStreak,
  calculateSubjectBalance,
  calculateSyllabusProgress,
  daysBetween,
  formatMinutesCompact,
  getBroadSubject,
  isChapterRevised,
  toLocalDateStr,
} from '../utils/calculations';
import { ProgressRing, SimpleBarChart } from './Charts';
import { getSubjectTheme } from '../utils/subjectTheme';
import { useBackDismiss } from '../hooks/useBackDismiss';

interface HomeDashboardProps {
  onNavigate: (page: NavPage) => void;
  onOpenClassSyllabus: (classLevel: ClassLevel) => void;
}

export function HomeDashboard({ onNavigate, onOpenClassSyllabus }: HomeDashboardProps) {
  const {
    profile,
    chapters,
    tasks,
    sessions,
    revisions,
    tests,
    neetExamDate,
    setNeetExamDate,
    mcqLogs,
    subjectTargets,
    dashboardLayout,
    updateDashboardLayout,
    resetDashboardLayout,
  } = useApp();
  const todayStr = toLocalDateStr();
  const [editingExamDate, setEditingExamDate] = useState(false);
  const [examDateDraft, setExamDateDraft] = useState(neetExamDate);
  const [nowTick, setNowTick] = useState(() => new Date());
  const [customizerOpen, setCustomizerOpen] = useState(false);
  useBackDismiss(customizerOpen || editingExamDate, () => {
    setCustomizerOpen(false);
    setEditingExamDate(false);
  });

  useEffect(() => {
    setExamDateDraft(neetExamDate);
  }, [neetExamDate]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = useMemo(
    () => calculateCountdownParts(neetExamDate, nowTick),
    [neetExamDate, nowTick]
  );

  const prepDay = Math.max(1, daysBetween(profile.prepStartDate, todayStr) + 1);
  const overall = calculateSyllabusProgress(chapters);
  const class11 = calculateSyllabusProgress(chapters, { classLevel: '11' });
  const class12 = calculateSyllabusProgress(chapters, { classLevel: '12' });
  const revisedChaptersCount = chapters.filter((c) => isChapterRevised(c, revisions)).length;

  const totalMinutes = sessions.reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const todayMinutes = sessions
    .filter((s) => s.date === todayStr)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);

  const todayTasks = tasks.filter((t) => t.date === todayStr && !t.isBacklog);
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const todayTaskPct = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;

  const todayMcqs = mcqLogs.filter((m) => m.date === todayStr);
  const todayMcqAttempted = todayMcqs.reduce((acc, m) => acc + m.attempted, 0);
  const todayMcqCorrect = todayMcqs.reduce((acc, m) => acc + m.correct, 0);
  const todayMcqAccPct =
    todayMcqAttempted > 0 ? Math.round((todayMcqCorrect / todayMcqAttempted) * 100) : 0;

  const subjectBalance = useMemo(
    () => calculateSubjectBalance(sessions, chapters),
    [sessions, chapters]
  );

  const dailyTargetProgress = useMemo(() => {
    const minsByBroad: Record<BroadSubject, number> = { Physics: 0, Chemistry: 0, Biology: 0 };
    const mcqsByBroad: Record<BroadSubject, number> = { Physics: 0, Chemistry: 0, Biology: 0 };
    for (const s of sessions) {
      if (s.date === todayStr) {
        minsByBroad[getBroadSubject(s.subject)] += Math.round(s.durationSeconds / 60);
      }
    }
    for (const m of todayMcqs) {
      mcqsByBroad[getBroadSubject(m.subject)] += m.attempted;
    }
    return (['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => {
      const target = subjectTargets[subj];
      const doneMins = minsByBroad[subj];
      const doneMcqs = mcqsByBroad[subj];
      const minPct = target.targetMinutes > 0 ? Math.min(100, Math.round((doneMins / target.targetMinutes) * 100)) : 100;
      const mcqPct = target.targetMcqs > 0 ? Math.min(100, Math.round((doneMcqs / target.targetMcqs) * 100)) : 100;
      const isPending = doneMins < target.targetMinutes || doneMcqs < target.targetMcqs;
      const bal = subjectBalance.find((b) => b.subject === subj);
      return {
        subject: subj,
        targetMinutes: target.targetMinutes,
        targetMcqs: target.targetMcqs,
        doneMins,
        doneMcqs,
        minPct,
        mcqPct,
        isPending,
        syllabusPct: bal?.completionPct ?? 0,
      };
    });
  }, [sessions, todayStr, todayMcqs, subjectTargets, subjectBalance]);

  const pendingTargetsCount = dailyTargetProgress.filter((d) => d.isPending).length;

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
      <section className="bg-gradient-to-br from-[#23395B] to-[#345482] dark:from-[#162742] dark:to-[#0F1C31] border border-[#2D4770]/40 dark:border-[#243958] text-white rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-xs font-medium text-[#A8D5BE]">
            Day {prepDay} of preparation · {profile.prepClass} · Target NEET {profile.targetYear}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
            Welcome back, {(profile.displayName || profile.fullName || 'Aspirant').split(' ')[0]}
          </h2>
          <p className="text-sm text-[#D6E3F3]">
            {todayTasks.length > 0
              ? `${todayDone} of ${todayTasks.length} tasks completed today · ${formatMinutesCompact(todayMinutes)} studied so far.`
              : `No tasks planned for today yet. Build your daily plan or start a focus block.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('my-day')}
            className="px-4 py-2.5 rounded-xl bg-[#548B70] hover:bg-[#46785F] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            Open My Day
          </button>
          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-2"
          >
            <Timer className="w-4 h-4" />
            Focus Timer
          </button>
          <button
            type="button"
            onClick={() => setCustomizerOpen((v) => !v)}
            aria-expanded={customizerOpen}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize Dashboard
          </button>
        </div>
      </section>

      {/* Customizable Dashboard Layout Controls */}
      {customizerOpen && (
        <section
          aria-label="Customize Dashboard Layout"
          className="bg-white dark:bg-[#132033] border border-[#CFE0F2] dark:border-[#294063] rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#23395B] dark:text-white">
                Customize Dashboard Widgets
              </h3>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Toggle visibility or reorder sections to match your daily NEET preparation workflow
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetDashboardLayout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#253247] dark:text-slate-200 hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Default
              </button>
              <button
                type="button"
                onClick={() => setCustomizerOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dashboardLayout.map((widget, idx) => (
              <div
                key={widget.id}
                className="p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/80 dark:border-[#243958] flex items-center justify-between gap-3"
              >
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#253247] dark:text-slate-200 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={widget.visible}
                    onChange={(e) => {
                      const next = dashboardLayout.map((w) =>
                        w.id === widget.id ? { ...w, visible: e.target.checked } : w
                      );
                      updateDashboardLayout(next);
                    }}
                    className="w-4 h-4 rounded text-[#548B70]"
                  />
                  <span className="truncate">{widget.label}</span>
                </label>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      if (idx === 0) return;
                      const next = dashboardLayout.slice();
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      updateDashboardLayout(next);
                    }}
                    aria-label={`Move ${widget.label} up`}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#132033] text-slate-600 dark:text-slate-300 disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === dashboardLayout.length - 1}
                    onClick={() => {
                      if (idx === dashboardLayout.length - 1) return;
                      const next = dashboardLayout.slice();
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      updateDashboardLayout(next);
                    }}
                    aria-label={`Move ${widget.label} down`}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#243958] bg-white dark:bg-[#132033] text-slate-600 dark:text-slate-300 disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dynamic Dashboard Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {dashboardLayout
          .filter((w) => w.visible)
          .map((widget) => {
            const widgetMap: Record<DashboardWidgetId, React.ReactNode> = {
              countdown: (
                /* NEET Exam Live Countdown Strip */
                <section
                  key="countdown"
                  data-widget-id="countdown"
                  className="lg:col-span-12 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF4FA] dark:bg-[#1B2C44] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-[#23395B] dark:text-[#7CC09D]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="font-display text-sm sm:text-base font-semibold text-[#253247] dark:text-slate-100">
                NEET Examination Countdown
              </h3>
              <span className="text-xs font-mono text-[#788397] dark:text-slate-400">
                Target {neetExamDate}
              </span>
            </div>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              {countdown.expired
                ? 'Exam target date reached — update target date for your next attempt.'
                : 'Live countdown to 2:00 PM IST exam start'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {editingExamDate ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setNeetExamDate(examDateDraft);
                setEditingExamDate(false);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="date"
                value={examDateDraft}
                onChange={(e) => setExamDateDraft(e.target.value)}
                aria-label="NEET exam target date"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingExamDate(false)}
                className="px-2 py-1.5 text-xs text-[#788397] dark:text-slate-400"
              >
                Cancel
              </button>
            </form>
          ) : (
            <>
              <div
                data-testid="neet-countdown-clock"
                className="grid grid-cols-4 gap-2 text-center"
              >
                {[
                  { val: countdown.days, label: 'Days' },
                  { val: countdown.hours, label: 'Hrs' },
                  { val: countdown.minutes, label: 'Min' },
                  { val: countdown.seconds, label: 'Sec' },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="px-2.5 py-1.5 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/80 dark:border-[#243958] min-w-[52px]"
                  >
                    <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#23395B] dark:text-slate-100 leading-tight">
                      {String(unit.val).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] text-[#788397] dark:text-slate-400 uppercase tracking-wide">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setEditingExamDate(true)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]"
              >
                Edit Date
              </button>
            </>
          )}
        </div>
      </section>
              ),
              kpis: (
                /* Primary KPI Summary Grid */
                <section
                  key="kpis"
                  data-widget-id="kpis"
                  className="lg:col-span-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4"
                >
        <div className="bg-[#EEF4FA] dark:bg-[#152437] border border-[#CFE0F2] dark:border-[#264160] rounded-2xl p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[#5276A7] dark:text-[#8FB3DF] font-medium">Overall Syllabus</p>
            <p className="text-2xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100 mt-1">
              {overall.completionPct}%
            </p>
            <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums whitespace-nowrap">
              {overall.completedCount}/{overall.totalCount} · {revisedChaptersCount} rev
            </p>
          </div>
          <div className="shrink-0">
            <ProgressRing percentage={overall.completionPct} size={46} strokeWidth={5} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
          <p className="text-xs text-[#788397] dark:text-slate-400">Today&apos;s Study</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
            {formatMinutesCompact(todayMinutes)}
          </p>
          <p className="text-xs text-[#548B70] dark:text-[#7CC09D] mt-0.5 tabular-nums font-medium">
            Goal {profile.dailyStudyGoalHours}h/day
          </p>
        </div>

        <div className="bg-[#FAF7F0] dark:bg-[#1E1C16] border border-[#EAE2CF] dark:border-[#373225] rounded-2xl p-4">
          <p className="text-xs text-[#788397] dark:text-slate-400">Total Study Hours</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
            {(totalMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
            {sessions.length} logged sessions
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('my-day')}
          className="text-left bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] hover:border-[#548B70] dark:hover:border-[#7CC09D] rounded-2xl p-4 transition-colors"
        >
          <p className="text-xs text-[#788397] dark:text-slate-400">Daily MCQs</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
            {todayMcqAttempted}
          </p>
          <p className="text-xs text-[#548B70] dark:text-[#7CC09D] mt-0.5 tabular-nums font-medium">
            {todayMcqAttempted > 0 ? `${todayMcqAccPct}% accuracy` : 'Log today in My Day'}
          </p>
        </button>

        <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
          <p className="text-xs text-[#788397] dark:text-slate-400">Today&apos;s Tasks</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
            {todayTaskPct}%
          </p>
          <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
            {todayDone}/{todayTasks.length} completed
          </p>
        </div>

        <div className="bg-[#E7F3EC] dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39] rounded-2xl p-4">
          <p className="text-xs text-[#548B70] dark:text-[#7CC09D] font-medium">Study Streak</p>
          <div className="flex items-center gap-2 mt-1">
            <Flame className="w-5 h-5 text-[#548B70] dark:text-[#7CC09D]" />
            <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100">
              {streak}d
            </p>
          </div>
          <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5">
            Consecutive active days
          </p>
        </div>
      </section>
              ),
              classCards: (
                /* Two Large Class Entry Sections: CLASS 11 & CLASS 12 */
                <section
                  key="classCards"
                  data-widget-id="classCards"
                  className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4"
                >
        {([
          {
            level: '11' as ClassLevel,
            title: 'CLASS 11',
            subtitle: 'Foundation · Physics, Chemistry, Botany & Zoology',
            stats: class11,
            tint: 'hover:border-[#5276A7] dark:hover:border-[#8FB3DF]',
            bar: 'bg-[#23395B] dark:bg-[#8FB3DF]',
          },
          {
            level: '12' as ClassLevel,
            title: 'CLASS 12',
            subtitle: 'Board & Core NEET · Physics, Chemistry, Botany & Zoology',
            stats: class12,
            tint: 'hover:border-[#548B70] dark:hover:border-[#7CC09D]',
            bar: 'bg-[#548B70] dark:bg-[#7CC09D]',
          },
        ]).map((cls) => (
          <button
            key={cls.level}
            type="button"
            onClick={() => onOpenClassSyllabus(cls.level)}
            className={`text-left bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] ${cls.tint} rounded-2xl p-6 transition-colors group`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#23395B] dark:text-white tracking-tight">
                  {cls.title}
                </h3>
                <p className="text-sm text-[#788397] dark:text-slate-400 mt-1">{cls.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 text-[#5276A7] dark:text-[#7CC09D] font-medium text-sm shrink-0">
                <span>Open</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                <span>
                  {cls.stats.completedCount} Completed · {cls.stats.inProgressCount} In Progress · {cls.stats.notStartedCount} Not Started
                </span>
                <span className="font-mono font-semibold text-[#253247] dark:text-slate-100">
                  {cls.stats.completionPct}%
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-full overflow-hidden">
                <div
                  className={`h-full ${cls.bar} rounded-full transition-all duration-300`}
                  style={{ width: `${cls.stats.completionPct}%` }}
                />
              </div>
            </div>
          </button>
        ))}
      </section>
              ),
              subjectTargets: (
                /* Subject-Wise Progress & Pending Daily Subject Targets */
                <section
                  key="subjectTargets"
                  data-widget-id="subjectTargets"
                  className="lg:col-span-12 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4"
                >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
              Subject Progress &amp; Pending Daily Targets
            </h3>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              {pendingTargetsCount === 0
                ? 'All three subject targets completed today'
                : `${pendingTargetsCount} subject target(s) still pending today across Physics, Chemistry & Biology`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('my-day')}
            className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline whitespace-nowrap"
          >
            Update Targets
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dailyTargetProgress.map((item) => {
            const theme = getSubjectTheme(item.subject === 'Biology' ? 'Botany' : item.subject);
            return (
              <div
                key={item.subject}
                className={`p-4 rounded-xl ${theme.cardBg} border ${theme.border} space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} aria-hidden="true" />
                    <span className="font-display font-semibold text-sm text-[#253247] dark:text-slate-100">
                      {item.subject}
                    </span>
                  </div>
                  <span className={`text-xs font-mono font-semibold tabular-nums ${theme.accentText}`}>
                    {item.syllabusPct}% syllabus
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#788397] dark:text-slate-400 tabular-nums">
                    <span>Study target</span>
                    <span className="font-mono font-medium text-[#253247] dark:text-slate-200">
                      {formatMinutesCompact(item.doneMins)} / {formatMinutesCompact(item.targetMinutes)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${theme.progressBar} rounded-full`}
                      style={{ width: `${item.minPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#788397] dark:text-slate-400 tabular-nums">
                    <span>Daily MCQs</span>
                    <span className="font-mono font-medium text-[#253247] dark:text-slate-200">
                      {item.doneMcqs} / {item.targetMcqs} Qs
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${theme.progressBar} rounded-full`}
                      style={{ width: `${item.mcqPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
              ),
              weeklyProgress: (
                <div
                  key="weeklyProgress"
                  data-widget-id="weeklyProgress"
                  className={`${
                    dashboardLayout.find((d) => d.id === 'chapterOverview')?.visible !== false
                      ? 'lg:col-span-7'
                      : 'lg:col-span-12'
                  } bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6`}
                >
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                        Weekly Study Progress
                      </h3>
                      <p className="text-xs text-[#788397] dark:text-slate-400">
                        Hours recorded across the last 7 days
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('progress')}
                      className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline whitespace-nowrap"
                    >
                      Full Analytics
                    </button>
                  </div>
                  <SimpleBarChart data={weeklyData} unit="h" goalValue={profile.dailyStudyGoalHours} />
                </div>
              ),
              chapterOverview: (
                <div
                  key="chapterOverview"
                  data-widget-id="chapterOverview"
                  className={`${
                    dashboardLayout.find((d) => d.id === 'weeklyProgress')?.visible !== false
                      ? 'lg:col-span-5'
                      : 'lg:col-span-12'
                  } bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5`}
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                      Chapter Status Overview
                    </h3>
                    <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5">
                      {overall.totalCount} active NEET-UG chapters across Class 11 & 12
                    </p>
                    <div className="grid grid-cols-3 gap-3 mt-4">
                      <div className="p-3 rounded-xl bg-[#E7F3EC] dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39]">
                        <p className="text-xl font-mono font-bold tabular-nums text-[#2E5C47] dark:text-[#7CC09D]">
                          {overall.completedCount}
                        </p>
                        <p className="text-xs text-[#548B70] dark:text-[#7CC09D] mt-0.5">Completed</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#EEF4FA] dark:bg-[#152437] border border-[#CFE0F2] dark:border-[#264160]">
                        <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-[#8FB3DF]">
                          {overall.inProgressCount}
                        </p>
                        <p className="text-xs text-[#5276A7] dark:text-[#8FB3DF] mt-0.5">In Progress</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#FAF7F0] dark:bg-[#1B273A] border border-[#EAE2CF] dark:border-[#263B59]">
                        <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-300">
                          {overall.notStartedCount}
                        </p>
                        <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5">Not Started</p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Secondary Tools Grid */}
                  <div>
                    <p className="text-xs font-medium text-[#788397] dark:text-slate-400 mb-2">
                      Preparation Tools
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'flashcards' as NavPage, label: 'Flashcards', icon: Layers },
                        { id: 'exam-sim' as NavPage, label: 'Exam Sim', icon: PlayCircle },
                        { id: 'bookmarks' as NavPage, label: 'Bookmarks', icon: Bookmark },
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
                            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#F6F8FB] dark:bg-[#1B2C44] hover:bg-[#EEF4FA] dark:hover:bg-[#223754] text-xs font-medium text-[#253247] dark:text-slate-200 transition-colors"
                          >
                            <Icon className="w-3.5 h-3.5 text-[#5276A7] dark:text-[#7CC09D] shrink-0" />
                            <span className="truncate">{tool.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ),
              revisionsAndTests: (
                /* Upcoming Revisions & Recent/Upcoming Tests */
                <section
                  key="revisionsAndTests"
                  data-widget-id="revisionsAndTests"
                  className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-5"
                >
        <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Upcoming Revision Tasks
              </h3>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                {overdueRevisionsCount > 0
                  ? `${overdueRevisionsCount} overdue · `
                  : ''}
                Spaced-repetition queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revision')}
              className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline whitespace-nowrap"
            >
              Manage
            </button>
          </div>
          {upcomingRevisions.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-[#548B70] dark:text-[#7CC09D] mx-auto" />
              <p className="text-sm text-[#788397] dark:text-slate-400">
                No upcoming revisions scheduled yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('revision')}
                className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
              >
                Schedule a chapter revision
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {upcomingRevisions.map((rev) => {
                const st = getSubjectTheme(rev.subject);
                return (
                  <div key={rev.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                          {rev.chapterName}
                        </p>
                        <p className="text-xs text-[#788397] dark:text-slate-400 truncate">
                          <span className={st.accentText}>{rev.subject}</span> · Day {rev.intervalDay}
                          {rev.topicName ? ` · ${rev.topicName}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#253247] dark:text-slate-300 shrink-0">
                      {rev.scheduledDate === todayStr ? 'Today' : rev.scheduledDate}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Tests & Upcoming Assessments
              </h3>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Chapter quizzes and full 720-mark mock exams
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tests')}
              className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          {upcomingTestTasks.length === 0 && recentTests.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <ClipboardCheck className="w-6 h-6 text-[#788397] mx-auto" />
              <p className="text-sm text-[#788397] dark:text-slate-400">
                No tests logged yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tests')}
                className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
              >
                Log a chapter test or mock exam
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {upcomingTestTasks.map((ut) => {
                const st = getSubjectTheme(ut.subject);
                return (
                  <div key={ut.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                          Upcoming: {ut.chapterName}
                        </p>
                        <p className="text-xs text-[#788397] dark:text-slate-400 truncate">
                          <span className={st.accentText}>{ut.subject}</span> · Scheduled{' '}
                          {ut.date === todayStr ? 'Today' : ut.date}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-medium text-[#23395B] dark:text-[#7CC09D] shrink-0">
                      {ut.estimatedMinutes}m
                    </span>
                  </div>
                );
              })}
              {recentTests.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                      {t.testName}
                    </p>
                    <p className="text-xs text-[#788397] dark:text-slate-400 truncate">
                      {t.testCategory === 'mock' ? 'Full Mock' : t.chapterName} · {t.date}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-semibold tabular-nums text-[#548B70] dark:text-[#7CC09D] shrink-0">
                    {t.marksObtained}/{t.maxMarks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
              ),
            };
            return widgetMap[widget.id];
          })}
      </div>
    </div>
  );
}
