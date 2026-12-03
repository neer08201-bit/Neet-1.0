import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Lightbulb,
  TrendingUp,
} from 'lucide-react';
import { ClassLevel, NavPage, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  addDays,
  buildStudyHeatmapData,
  calculatePreparationIntelligence,
  calculateSubjectBalance,
  calculateSyllabusProgress,
  calculateTestAccuracy,
  calculateTestPercentage,
  calculateWeeklyReport,
  generateSmartRecommendations,
  getRecentMonthBuckets,
  toLocalDateStr,
} from '../utils/calculations';
import {
  calculateAccuracyTimeline,
  calculateAchievements,
  calculateQuestionTimeAnalysis,
  calculateRevisionEffectiveness,
  calculateSubjectTestComparison,
} from '../utils/advancedAnalytics';
import { SimpleBarChart, SimpleLineChart } from './Charts';
import { getSubjectTheme } from '../utils/subjectTheme';

interface ProgressViewProps {
  onNavigate: (page: NavPage) => void;
  onOpenChapter: (chapterId: string) => void;
}

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function ProgressView({ onNavigate, onOpenChapter }: ProgressViewProps) {
  const { profile, chapters, tasks, sessions, revisions, tests, mistakes, mcqLogs, flashcards, examAttempts } =
    useApp();
  const todayStr = toLocalDateStr();
  const [studyWindow, setStudyWindow] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const overall = calculateSyllabusProgress(chapters);
  const c11 = calculateSyllabusProgress(chapters, { classLevel: '11' });
  const c12 = calculateSyllabusProgress(chapters, { classLevel: '12' });

  const subjectMatrix = useMemo(() => {
    const rows: Array<{
      classLevel: ClassLevel;
      subject: SubjectName;
      completionPct: number;
      completedCount: number;
      totalCount: number;
      hoursSpent: number;
    }> = [];
    (['11', '12'] as ClassLevel[]).forEach((lvl) => {
      SUBJECTS.forEach((subj) => {
        const st = calculateSyllabusProgress(chapters, { classLevel: lvl, subject: subj });
        rows.push({
          classLevel: lvl,
          subject: subj,
          completionPct: st.completionPct,
          completedCount: st.completedCount,
          totalCount: st.totalCount,
          hoursSpent: Number((st.totalMinutes / 60).toFixed(1)),
        });
      });
    });
    return rows;
  }, [chapters]);

  const totalStudyHours = Number(
    (sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 3600).toFixed(1)
  );
  const totalQuestionsSolved =
    chapters.reduce((acc, c) => acc + (c.questionsSolved || 0), 0);
  const avgTestScorePct =
    tests.length > 0
      ? Math.round(
          tests.reduce((acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks), 0) /
            tests.length
        )
      : 0;
  const avgAccuracyPct =
    tests.length > 0
      ? Math.round(
          tests.reduce((acc, t) => acc + calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers), 0) /
            tests.length
        )
      : 0;
  const completedRevs = revisions.filter((r) => r.status === 'completed').length;
  const revisionPct =
    revisions.length > 0 ? Math.round((completedRevs / revisions.length) * 100) : 0;

  // Daily / Weekly / Monthly study hours bars
  const studyHoursData = useMemo(() => {
    if (studyWindow === 'daily') {
      return Array.from({ length: 7 }, (_, i) => {
        const dStr = addDays(todayStr, i - 6);
        const dt = new Date(`${dStr}T00:00:00`);
        const hrs =
          sessions
            .filter((s) => s.date === dStr)
            .reduce((acc, s) => acc + s.durationSeconds, 0) / 3600;
        return {
          label: dt.toLocaleDateString('en-US', { weekday: 'short' }),
          value: Number(hrs.toFixed(1)),
        };
      });
    }
    if (studyWindow === 'weekly') {
      return [3, 2, 1, 0].map((wAgo) => {
        const end = addDays(todayStr, -wAgo * 7);
        const start = addDays(end, -6);
        const hrs =
          sessions
            .filter((s) => s.date >= start && s.date <= end)
            .reduce((acc, s) => acc + s.durationSeconds, 0) / 3600;
        return {
          label: wAgo === 0 ? 'This Wk' : `${wAgo}w ago`,
          value: Number(hrs.toFixed(1)),
        };
      });
    }
    return getRecentMonthBuckets(new Date(), 3).map(({ prefix, label }) => {
      const hrs =
        sessions
          .filter((s) => s.date.startsWith(prefix))
          .reduce((acc, s) => acc + s.durationSeconds, 0) / 3600;
      return {
        label,
        value: Number(hrs.toFixed(1)),
      };
    });
  }, [studyWindow, sessions, todayStr]);

  // Questions solved over last 7 days
  const questionsData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dStr = addDays(todayStr, i - 6);
      const dt = new Date(`${dStr}T00:00:00`);
      const q = tasks
        .filter((t) => t.completed && t.date === dStr)
        .reduce((acc, t) => acc + (t.questionsSolved || 0), 0);
      return {
        label: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        value: q,
      };
    });
  }, [tasks, todayStr]);

  const testLineData = tests
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => ({
      label: t.date.slice(5),
      value: calculateTestPercentage(t.marksObtained, t.maxMarks),
    }));

  const recommendations = useMemo(
    () =>
      generateSmartRecommendations({
        todayStr,
        chapters,
        tasks,
        backlogTasks: tasks.filter((t) => !t.completed && t.isBacklog),
        sessions,
        revisions,
        tests,
        mistakes,
      }),
    [todayStr, chapters, tasks, sessions, revisions, tests, mistakes]
  );

  const heatmap = useMemo(
    () => buildStudyHeatmapData(sessions, todayStr, 18),
    [sessions, todayStr]
  );

  const subjectBalance = useMemo(
    () => calculateSubjectBalance(sessions, chapters),
    [sessions, chapters]
  );

  const weeklyReport = useMemo(
    () =>
      calculateWeeklyReport({
        todayStr,
        sessions,
        chapters,
        tasks,
        revisions,
        mcqLogs,
      }),
    [todayStr, sessions, chapters, tasks, revisions, mcqLogs]
  );

  const intelligence = useMemo(
    () =>
      calculatePreparationIntelligence({
        todayStr,
        chapters,
        sessions,
        revisions,
        tests,
        mistakes,
      }),
    [todayStr, chapters, sessions, revisions, tests, mistakes]
  );

  const accuracyTimeline = useMemo(
    () => calculateAccuracyTimeline(tests, mcqLogs),
    [tests, mcqLogs]
  );

  const subjectTestComparison = useMemo(
    () => calculateSubjectTestComparison(tests, examAttempts),
    [tests, examAttempts]
  );

  const questionTimeAnalysis = useMemo(
    () => calculateQuestionTimeAnalysis(tests, examAttempts),
    [tests, examAttempts]
  );

  const revisionEffectiveness = useMemo(
    () => calculateRevisionEffectiveness(revisions, chapters, tests),
    [revisions, chapters, tests]
  );

  const achievements = useMemo(
    () =>
      calculateAchievements({
        chapters,
        sessions,
        tests,
        revisions,
        flashcards,
        todayStr,
      }),
    [chapters, sessions, tests, revisions, flashcards, todayStr]
  );
  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      {/* Total Preparation Statistics */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Study Hours', value: `${totalStudyHours}h`, sub: `${sessions.length} sessions` },
          { label: 'Questions Solved', value: `${totalQuestionsSolved}`, sub: 'Across all chapters' },
          { label: 'Tests Taken', value: `${tests.length}`, sub: `Avg ${avgTestScorePct}% · ${avgAccuracyPct}% acc` },
          { label: 'Revision Consistency', value: `${revisionPct}%`, sub: `${completedRevs}/${revisions.length} completed` },
          { label: 'Entire NEET Syllabus', value: `${overall.completionPct}%`, sub: `${overall.completedCount}/${overall.totalCount} chapters` },
          { label: 'Class 11 Overall', value: `${c11.completionPct}%`, sub: `${c11.completedCount}/${c11.totalCount} chapters` },
          { label: 'Class 12 Overall', value: `${c12.completionPct}%`, sub: `${c12.completedCount}/${c12.totalCount} chapters` },
          { label: 'Chapters Remaining', value: `${overall.totalCount - overall.completedCount}`, sub: `${overall.inProgressCount} in progress` },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4"
          >
            <p className="text-xs text-[#788397] dark:text-slate-400">{stat.label}</p>
            <p className="text-2xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
              {stat.value}
            </p>
            <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">{stat.sub}</p>
          </div>
        ))}
      </section>

      {/* Study Consistency Heatmap (GitHub-style Activity Calendar) */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Study Activity Heatmap (Last 18 Weeks)
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                {heatmap.activeDays} active days out of {heatmap.totalDays} ({heatmap.consistencyPct}% consistency) · {heatmap.totalHours}h logged
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#788397] dark:text-slate-400">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`w-3 h-3 rounded-xs ${
                  lvl === 0
                    ? 'bg-slate-100 dark:bg-[#1B2C44]'
                    : lvl === 1
                      ? 'bg-[#C9E4D5] dark:bg-[#1E4032]'
                      : lvl === 2
                        ? 'bg-[#8EC6A8] dark:bg-[#2E6B51]'
                        : lvl === 3
                          ? 'bg-[#548B70] dark:bg-[#499D77]'
                          : 'bg-[#23395B] dark:bg-[#7CC09D]'
                }`}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5 min-w-max">
            <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] text-[#788397] dark:text-slate-400 leading-none items-center">
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
              <span>Sun</span>
            </div>
            {heatmap.weeks.map((col, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {col.map((cell) => {
                  const colorCls = cell.inFuture
                    ? 'bg-transparent border border-dashed border-slate-200/60 dark:border-[#20324D]/60'
                    : cell.level === 0
                      ? 'bg-slate-100 dark:bg-[#1B2C44]'
                      : cell.level === 1
                        ? 'bg-[#C9E4D5] dark:bg-[#1E4032]'
                        : cell.level === 2
                          ? 'bg-[#8EC6A8] dark:bg-[#2E6B51]'
                          : cell.level === 3
                            ? 'bg-[#548B70] dark:bg-[#499D77]'
                            : 'bg-[#23395B] dark:bg-[#7CC09D]';
                  return (
                    <div
                      key={cell.date}
                      title={
                        cell.inFuture
                          ? `${cell.date} (upcoming)`
                          : `${cell.date}: ${cell.hours}h (${cell.minutes} mins)`
                      }
                      aria-label={`${cell.date}: ${cell.hours} hours studied`}
                      className={`w-3.5 h-3.5 rounded-xs ${colorCls}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Subject Balance & Weekly Performance Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Subject Balance */}
        <section className="lg:col-span-6 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#23395B] dark:text-[#8FB3DF]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Subject Study Time Balance
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Distribution across Physics, Chemistry, and Biology (Botany + Zoology)
              </p>
            </div>
          </div>

          <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-[#1B2C44] flex">
            {subjectBalance.map((b) => {
              const barCls =
                b.subject === 'Physics'
                  ? 'bg-[#23395B] dark:bg-[#6A94CC]'
                  : b.subject === 'Chemistry'
                    ? 'bg-[#C4823B] dark:bg-[#D99B52]'
                    : 'bg-[#548B70] dark:bg-[#7CC09D]';
              return (
                <div
                  key={b.subject}
                  style={{ width: `${b.sharePct}%` }}
                  title={`${b.subject}: ${b.hours}h (${b.sharePct}%)`}
                  className={`h-full ${barCls} transition-all duration-300`}
                />
              );
            })}
          </div>

          <div className="space-y-3">
            {subjectBalance.map((b) => {
              const theme = getSubjectTheme(b.subject === 'Biology' ? 'Botany' : b.subject);
              return (
                <div
                  key={b.subject}
                  className="p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${theme.dot}`} aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                        {b.subject}
                      </p>
                      <p className="text-[11px] text-[#788397] dark:text-slate-400 tabular-nums">
                        {b.completedCount}/{b.totalCount} chapters done ({b.completionPct}%)
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-sm font-bold text-[#253247] dark:text-slate-100">
                      {b.hours}h ({b.sharePct}%)
                    </p>
                    <p className="text-[11px] text-[#788397] dark:text-slate-400">
                      {b.subject === 'Biology' ? 'NEET weight: 50%' : 'NEET weight: 25%'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Weekly Performance Report */}
        <section className="lg:col-span-6 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                  Weekly Performance Report
                </h2>
                <p className="text-xs text-[#788397] dark:text-slate-400">
                  Last 7 days vs previous week ({profile.weeklyStudyGoalHours}h weekly goal)
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                weeklyReport.studyHoursDelta >= 0
                  ? 'text-[#548B70] dark:text-[#7CC09D]'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {weeklyReport.studyHoursDelta >= 0 ? '+' : ''}
              {weeklyReport.studyHoursDelta}h vs prev wk
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              {
                label: 'Weekly Hours',
                value: `${weeklyReport.weekStudyHours}h`,
                sub: `${Math.min(100, Math.round((weeklyReport.weekStudyHours / Math.max(1, profile.weeklyStudyGoalHours)) * 100))}% of goal`,
              },
              {
                label: 'Chapters Touched',
                value: `${weeklyReport.chaptersProgressedThisWeek}`,
                sub: `${weeklyReport.chaptersCompletedThisWeek} marked completed`,
              },
              {
                label: 'MCQs Practised',
                value: `${weeklyReport.mcqsAttempted}`,
                sub:
                  weeklyReport.mcqsAttempted > 0 && weeklyReport.mcqsCorrect > 0
                    ? `${weeklyReport.mcqAccuracyPct}% accuracy`
                    : 'Log Daily MCQs in My Day',
              },
              {
                label: 'Tasks Done',
                value: `${weeklyReport.tasksCompleted}`,
                sub: 'Completed this week',
              },
              {
                label: 'Revisions Done',
                value: `${weeklyReport.revisionsCompleted}`,
                sub: 'Spaced repetition',
              },
              {
                label: 'Prev Week Hours',
                value: `${weeklyReport.prevWeekStudyHours}h`,
                sub: 'Baseline comparison',
              },
            ].map((cell) => (
              <div
                key={cell.label}
                className="p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958]"
              >
                <p className="text-[11px] text-[#788397] dark:text-slate-400">{cell.label}</p>
                <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-0.5">
                  {cell.value}
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 truncate">{cell.sub}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Preparation Intelligence (Automated Data Analytics) */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#23395B] dark:text-[#7CC09D]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Preparation Intelligence
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Automated diagnostics computed from your study sessions, revisions, and test accuracy
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-[#253247] dark:text-slate-200">
              30d Consistency: <strong>{intelligence.consistency30dPct}%</strong> ({intelligence.activeDaysLast30}/30d)
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#EEF4FA] dark:bg-[#152437] border border-[#CFE0F2] dark:border-[#264160] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#23395B] dark:text-[#8FB3DF]">
            Score Progression Over Time
          </span>
          <span className="text-xs text-[#253247] dark:text-slate-200 font-medium">
            {intelligence.performanceTrendLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Subjects Requiring Attention */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#23395B] dark:text-slate-100 uppercase tracking-wide">
              Subjects Requiring Attention
            </h3>
            <div className="space-y-2">
              {intelligence.subjectsNeedingAttention.map((item) => (
                <div key={item.subject} className="text-xs space-y-0.5">
                  <p className="font-semibold text-[#253247] dark:text-slate-100">
                    {item.subject} · {item.completionPct}% syllabus
                  </p>
                  <p className="text-[#788397] dark:text-slate-400">{item.reason}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Chapters Pending Revision */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#23395B] dark:text-slate-100 uppercase tracking-wide">
              Chapters Pending Revision ({intelligence.chaptersPendingRevision.length})
            </h3>
            {intelligence.chaptersPendingRevision.length === 0 ? (
              <p className="text-xs text-[#548B70] dark:text-[#7CC09D]">
                No overdue or unrevised chapters flagged.
              </p>
            ) : (
              <div className="space-y-2">
                {intelligence.chaptersPendingRevision.map((c) => (
                  <button
                    key={c.chapterId}
                    type="button"
                    onClick={() => onOpenChapter(c.chapterId)}
                    className="w-full text-left text-xs hover:underline space-y-0.5"
                  >
                    <p className="font-semibold text-[#253247] dark:text-slate-100 truncate">
                      {c.chapterName} ({c.subject})
                    </p>
                    <p className="text-[#788397] dark:text-slate-400">{c.reason}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Weak Chapters Based on Test Accuracy */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#23395B] dark:text-slate-100 uppercase tracking-wide">
              Weak Chapters by Test Accuracy ({intelligence.weakChaptersByAccuracy.length})
            </h3>
            {intelligence.weakChaptersByAccuracy.length === 0 ? (
              <p className="text-xs text-[#788397] dark:text-slate-400">
                No chapter tests under 80% accuracy yet. Log chapter quizzes in Tests.
              </p>
            ) : (
              <div className="space-y-2">
                {intelligence.weakChaptersByAccuracy.map((w) => (
                  <button
                    key={w.chapterId}
                    type="button"
                    onClick={() => onOpenChapter(w.chapterId)}
                    className="w-full text-left text-xs hover:underline space-y-0.5"
                  >
                    <p className="font-semibold text-[#253247] dark:text-slate-100 truncate">
                      {w.chapterName} ({w.subject})
                    </p>
                    <p className="text-amber-700 dark:text-amber-400 font-mono tabular-nums">
                      {w.accuracyPct}% accuracy · {w.scorePct}% test score
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Class 11 & Class 12 Subject Breakdown */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Subject-Wise Syllabus Progress (Class 11 & Class 12)
          </h2>
          <p className="text-xs text-[#788397] dark:text-slate-400">
            Physics, Chemistry, Botany, and Zoology completion across both classes
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {subjectMatrix.map((row) => {
            const theme = getSubjectTheme(row.subject);
            return (
              <div
                key={`${row.classLevel}_${row.subject}`}
                className={`p-4 rounded-xl ${theme.cardBg} border ${theme.border} space-y-2`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#253247] dark:text-slate-100 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} aria-hidden="true" />
                    Class {row.classLevel} {row.subject}
                  </span>
                  <span className={`font-mono font-bold tabular-nums ${theme.accentText}`}>
                    {row.completionPct}%
                  </span>
                </div>
                <div className="h-2 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${theme.progressBar} rounded-full`}
                    style={{ width: `${row.completionPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 tabular-nums">
                  {row.completedCount}/{row.totalCount} chapters · {row.hoursSpent}h logged
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Study Hours Trend
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['daily', 'weekly', 'monthly'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setStudyWindow(w)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize ${
                    studyWindow === w
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <SimpleBarChart data={studyHoursData} unit="h" />
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Questions Solved (Last 7 Days)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Logged via completed daily practice tasks
            </p>
          </div>
          <SimpleBarChart
            data={questionsData}
            unit=""
            emptyLabel="Log solved question counts when completing tasks in My Day."
          />
        </section>
      </div>

      {/* Test Performance Trend & Smart Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Test Performance (%)
          </h3>
          <SimpleLineChart data={testLineData} maxY={100} unit="%" />
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Smart Study Recommendations
            </h3>
          </div>

          {recommendations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Keep logging sessions, revisions, tests, and mistakes—actionable recommendations will appear automatically based on your real data.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {rec.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{rec.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (rec.targetPage === 'syllabus' && rec.chapterId) {
                        onOpenChapter(rec.chapterId);
                      } else {
                        onNavigate(rec.targetPage);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0F2744] dark:text-emerald-400 shrink-0 whitespace-nowrap"
                  >
                    {rec.actionLabel}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Advanced Performance Analytics */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Advanced Performance Analytics
          </h2>
          <p className="text-xs text-[#788397] dark:text-slate-400">
            Accuracy trajectory, subject-wise test comparison, question-solving pace, and spaced revision impact
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Accuracy Timeline */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                Accuracy Timeline (%)
              </h3>
              <span className="text-[11px] text-[#788397] dark:text-slate-400">
                Tests &amp; Daily MCQ Logs
              </span>
            </div>
            <SimpleLineChart
              data={accuracyTimeline.map((pt) => ({ label: pt.label, value: pt.value }))}
              maxY={100}
              unit="%"
              emptyLabel="Log tests or daily MCQs to chart accuracy progression over time."
            />
          </div>

          {/* Subject-Wise Performance Comparison */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                Subject-Wise Test Performance
              </h3>
              <span className="text-[11px] text-[#788397] dark:text-slate-400">
                Score share &amp; accuracy
              </span>
            </div>
            <div className="space-y-3">
              {subjectTestComparison.map((row) => {
                const barCls =
                  row.subject === 'Physics'
                    ? 'bg-[#23395B] dark:bg-[#6A94CC]'
                    : row.subject === 'Chemistry'
                      ? 'bg-[#C4823B] dark:bg-[#D99B52]'
                      : 'bg-[#548B70] dark:bg-[#7CC09D]';
                return (
                  <div key={row.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#253247] dark:text-slate-100">
                        {row.subject}
                      </span>
                      <span className="font-mono tabular-nums text-[#788397] dark:text-slate-400">
                        {row.mockAvgMarks !== null
                          ? `Mock ${row.mockAvgMarks}/${row.mockMaxMarks} · `
                          : ''}
                        {row.avgScorePct}% score · {row.accuracyPct === null ? 'accuracy n/a' : `${row.accuracyPct}% acc`}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 dark:bg-[#1B2C44] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barCls} rounded-full transition-all duration-300`}
                        style={{ width: `${row.avgScorePct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Question-Solving Time Analysis */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#23395B] dark:text-[#8FB3DF]" />
                <h3 className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                  Question-Solving Time Analysis
                </h3>
              </div>
              <span
                className={`text-xs font-mono font-semibold ${
                  questionTimeAnalysis.paceVerdict === 'On NEET Pace'
                    ? 'text-[#548B70] dark:text-[#7CC09D]'
                    : questionTimeAnalysis.paceVerdict === 'No Timed Data'
                      ? 'text-[#788397] dark:text-slate-400'
                      : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {questionTimeAnalysis.paceVerdict}
              </span>
            </div>

            {questionTimeAnalysis.totalTimedQuestions === 0 ? (
              <p className="text-xs text-[#788397] dark:text-slate-400 py-4">
                Complete a test in Tests or Exam Simulator to measure your average seconds per question against the 60s NEET pace.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-white dark:bg-[#132033] border border-slate-200/70 dark:border-[#20324D]">
                    <p className="text-[11px] text-[#788397] dark:text-slate-400">Your Average Pace</p>
                    <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100">
                      {questionTimeAnalysis.avgSecondsPerQuestion}s / Q
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-[#132033] border border-slate-200/70 dark:border-[#20324D]">
                    <p className="text-[11px] text-[#788397] dark:text-slate-400">NEET Target Benchmark</p>
                    <p className="text-xl font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D]">
                      {questionTimeAnalysis.benchmarkSeconds}s / Q
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-slate-200/70 dark:divide-[#20324D]">
                  {questionTimeAnalysis.recentRecords.slice(0, 4).map((rec, i) => (
                    <div key={`${rec.name}_${i}`} className="py-2 flex items-center justify-between text-xs gap-2">
                      <span className="text-[#253247] dark:text-slate-200 truncate">{rec.name}</span>
                      <span className="font-mono tabular-nums text-[#788397] dark:text-slate-400 shrink-0">
                        {rec.secPerQ}s/Q ({rec.questionsCount} Qs)
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Revision Effectiveness Tracking */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                Revision Effectiveness
              </h3>
              <span className="text-xs font-mono text-[#548B70] dark:text-[#7CC09D]">
                {revisionEffectiveness.completedRevisions} completed
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-white dark:bg-[#132033] border border-slate-200/70 dark:border-[#20324D]">
                <p className="text-[11px] text-[#788397] dark:text-slate-400">Average Recall Quality</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100">
                  {revisionEffectiveness.avgRecallRating > 0
                    ? `${revisionEffectiveness.avgRecallRating} / 5`
                    : '—'}
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400">
                  {revisionEffectiveness.highRecallSharePct}% strong recall (≥4)
                </p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#132033] border border-slate-200/70 dark:border-[#20324D]">
                <p className="text-[11px] text-[#788397] dark:text-slate-400">Revised vs Unrevised Score</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D]">
                  {revisionEffectiveness.revisedChapterAvgScorePct !== null
                    ? `${revisionEffectiveness.revisedChapterAvgScorePct}%`
                    : '—'}
                  <span className="text-xs font-normal text-[#788397] dark:text-slate-400">
                    {revisionEffectiveness.unrevisedChapterAvgScorePct !== null
                      ? ` vs ${revisionEffectiveness.unrevisedChapterAvgScorePct}%`
                      : ''}
                  </span>
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400">
                  Chapter test score comparison
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Milestones (Calm Achievement System) */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Academic Milestones
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Track steady syllabus mastery, daily study streaks, and mock exam consistency
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-[#23395B] dark:text-[#7CC09D] tabular-nums">
            {unlockedAchievementsCount} / {achievements.length} achieved
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-xl border space-y-2.5 ${
                ach.unlocked
                  ? 'bg-[#E7F3EC]/60 dark:bg-[#13261E] border-[#C9E4D5] dark:border-[#244A39]'
                  : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/80 dark:border-[#243958]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#788397] dark:text-slate-400">
                    {ach.category}
                  </p>
                  <p className="text-sm font-semibold text-[#253247] dark:text-slate-100 truncate">
                    {ach.title}
                  </p>
                </div>
                {ach.unlocked && (
                  <CheckCircle2 className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#788397] dark:text-slate-400">{ach.description}</p>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#253247] dark:text-slate-300">
                  <span>
                    {Math.min(ach.current, ach.target)} / {ach.target}
                  </span>
                  <span>{ach.progressPct}%</span>
                </div>
                <div className="h-1.5 bg-white dark:bg-[#1B2C44] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ach.unlocked ? 'bg-[#548B70] dark:bg-[#7CC09D]' : 'bg-[#23395B] dark:bg-[#6A94CC]'
                    }`}
                    style={{ width: `${ach.progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
