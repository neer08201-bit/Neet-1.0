import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { ClassLevel, RevisionItem, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import { addDays, toLocalDateStr } from '../utils/calculations';
import { getSubjectTheme } from '../utils/subjectTheme';
import { useBackDismiss } from '../hooks/useBackDismiss';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function RevisionView() {
  const {
    profile,
    chapters,
    revisions,
    updateProfile,
    scheduleRevisionsForChapter,
    completeRevision,
    rescheduleRevision,
    deleteRevision,
  } = useApp();

  const todayStr = toLocalDateStr();
  const [tab, setTab] = useState<'today' | 'overdue' | 'upcoming' | 'completed'>('today');

  // New Revision Schedule Form
  const [classLevel, setClassLevel] = useState<ClassLevel>('11');
  const [subject, setSubject] = useState<SubjectName>('Physics');
  const availableChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.classLevel === classLevel && c.subject === subject)
        .sort((a, b) => a.order - b.order),
    [chapters, classLevel, subject]
  );
  const [chapterId, setChapterId] = useState<string>(availableChapters[0]?.id || '');
  const [topicName, setTopicName] = useState('');
  const [baseDate, setBaseDate] = useState(todayStr);

  // Recall rating modal state
  const [completingRev, setCompletingRev] = useState<RevisionItem | null>(null);
  useBackDismiss(Boolean(completingRev), () => setCompletingRev(null));
  const [recallRating, setRecallRating] = useState(4);
  const [revNotes, setRevNotes] = useState('');

  React.useEffect(() => {
    if (availableChapters.length > 0 && !availableChapters.some((c) => c.id === chapterId)) {
      setChapterId(availableChapters[0].id);
    }
  }, [availableChapters, chapterId]);

  const overdue = revisions
    .filter((r) => r.status === 'pending' && r.scheduledDate < todayStr)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const dueToday = revisions.filter(
    (r) => r.status === 'pending' && r.scheduledDate === todayStr
  );
  const upcoming = revisions
    .filter((r) => r.status === 'pending' && r.scheduledDate > todayStr)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const completed = revisions
    .filter((r) => r.status === 'completed')
    .sort((a, b) => b.completedDate.localeCompare(a.completedDate));

  // Identify chapters needing attention from low recall ratings or overdue items
  const weakChapters = useMemo(() => {
    const map = new Map<string, { chapterName: string; subject: string; reason: string }>();
    for (const r of completed) {
      if (r.recallRating > 0 && r.recallRating <= 3) {
        map.set(r.chapterId, {
          chapterName: r.chapterName,
          subject: r.subject,
          reason: `Low recall score (${r.recallRating}/5) on Day ${r.intervalDay} revision`,
        });
      }
    }
    for (const r of overdue) {
      if (!map.has(r.chapterId)) {
        map.set(r.chapterId, {
          chapterName: r.chapterName,
          subject: r.subject,
          reason: `Overdue since ${r.scheduledDate}`,
        });
      }
    }
    return Array.from(map.entries()).map(([id, val]) => ({ id, ...val }));
  }, [completed, overdue]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterId) return;
    await scheduleRevisionsForChapter(chapterId, topicName, baseDate);
    setTopicName('');
  };

  const confirmComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingRev) return;
    await completeRevision(completingRev.id, recallRating, revNotes);
    setCompletingRev(null);
    setRevNotes('');
  };

  const activeList =
    tab === 'today'
      ? dueToday
      : tab === 'overdue'
        ? overdue
        : tab === 'upcoming'
          ? upcoming
          : completed;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Schedule Spaced Revisions Form */}
        <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
              Schedule Spaced Revisions
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Intervals: Day {profile.revisionIntervals.join(', Day ')}
              </p>
              {profile.revisionIntervals.join(',') !== '1,3,7,15,30' && (
                <button
                  type="button"
                  onClick={() => void updateProfile({ revisionIntervals: [1, 3, 7, 15, 30] })}
                  className="text-[11px] font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
                >
                  Use 1, 3, 7, 15, 30d
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSchedule} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Class</label>
                <select
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="11">Class 11</option>
                  <option value="12">Class 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectName)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Chapter</label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {availableChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Topic Focus (optional)
              </label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Nernst Equation & Graphs"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Initial Study Date
              </label>
              <input
                type="date"
                value={baseDate}
                onChange={(e) => setBaseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Create Revision Cycle
            </button>
          </form>

          {weakChapters.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-[#20324D] space-y-2">
              <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Topics Needing Extra Attention
              </h3>
              <div className="space-y-1.5">
                {weakChapters.slice(0, 4).map((w) => (
                  <div
                    key={w.id}
                    className="p-2.5 rounded-xl bg-[#FDF1EA] dark:bg-[#2D1E16] border border-[#F3D8C8] dark:border-[#553829] text-xs"
                  >
                    <p className="font-semibold text-[#253247] dark:text-slate-100">
                      {w.chapterName} ({w.subject})
                    </p>
                    <p className="text-[#788397] dark:text-slate-400">{w.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Revision Queue List */}
        <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl overflow-x-auto">
            {([
              { id: 'today', label: `Today (${dueToday.length})` },
              { id: 'overdue', label: `Overdue (${overdue.length})` },
              { id: 'upcoming', label: `Upcoming (${upcoming.length})` },
              { id: 'completed', label: `Completed (${completed.length})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  tab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeList.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <RotateCcw className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No revisions in this view.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeList.map((rev) => {
                const st = getSubjectTheme(rev.subject);
                const isOverdue = rev.status === 'pending' && rev.scheduledDate < todayStr;
                return (
                  <div
                    key={rev.id}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      rev.status === 'completed'
                        ? 'bg-[#E7F3EC]/60 dark:bg-[#13261E]/70 border-[#C9E4D5] dark:border-[#244A39]'
                        : isOverdue
                          ? 'bg-[#FDF1EA]/70 dark:bg-[#2D1E16]/70 border-[#F3D8C8] dark:border-[#553829]'
                          : 'bg-[#EEF4FA]/50 dark:bg-[#152437]/70 border-[#CFE0F2]/80 dark:border-[#264160]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-[#253247] dark:text-slate-100 flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                        <span className="truncate">
                          {rev.chapterName}
                          {rev.topicName ? ` — ${rev.topicName}` : ''}
                        </span>
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                        Class {rev.classLevel} · <span className={st.accentText}>{rev.subject}</span> · Day {rev.intervalDay} ·{' '}
                        {rev.status === 'completed'
                          ? `Completed ${rev.completedDate} · Recall ${rev.recallRating}/5`
                          : `Scheduled ${rev.scheduledDate}`}
                      </p>
                      {rev.notes && (
                        <p className="text-xs text-[#253247] dark:text-slate-300">{rev.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rev.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setCompletingRev(rev);
                              setRecallRating(4);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#548B70] text-white text-xs font-medium"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Complete
                          </button>
                        <button
                          type="button"
                          onClick={() => rescheduleRevision(rev.id, addDays(todayStr, 1))}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                        >
                          +1 Day
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteRevision(rev.id)}
                      aria-label={`Delete revision ${rev.chapterName}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recall Rating Modal */}
      {completingRev && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={confirmComplete}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Complete Revision
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {completingRev.chapterName} (Day {completingRev.intervalDay})
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                How well did you recall this topic? ({recallRating}/5)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRecallRating(num)}
                    className={`py-2 rounded-xl text-sm font-mono font-semibold border ${
                      recallRating === num
                        ? 'bg-[#0F2744] text-white border-[#0F2744] dark:bg-emerald-600 dark:border-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                1 = Struggled · 3 = Partial recall · 5 = Effortless recall
              </p>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Revision Notes
              </label>
              <input
                type="text"
                value={revNotes}
                onChange={(e) => setRevNotes(e.target.value)}
                placeholder="Weak sub-topics to revisit..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompletingRev(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium"
              >
                Save Revision
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
