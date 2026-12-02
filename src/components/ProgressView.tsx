import React, { useMemo, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { ClassLevel, NavPage, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  addDays,
  calculateSyllabusProgress,
  calculateTestAccuracy,
  calculateTestPercentage,
  generateSmartRecommendations,
  getRecentMonthBuckets,
  toLocalDateStr,
} from '../utils/calculations';
import { SimpleBarChart, SimpleLineChart } from './Charts';
import { getSubjectTheme } from '../utils/subjectTheme';

interface ProgressViewProps {
  onNavigate: (page: NavPage) => void;
  onOpenChapter: (chapterId: string) => void;
}

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function ProgressView({ onNavigate, onOpenChapter }: ProgressViewProps) {
  const { chapters, tasks, sessions, revisions, tests, mistakes } = useApp();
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
    </div>
  );
}
