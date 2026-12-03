import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  BroadSubject,
  ClassLevel,
  DailySubjectTargets,
  StudyTask,
  SubjectName,
  TaskPriority,
  TaskType,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  addDays,
  buildBacklogRecoveryPlan,
  calculateDailyComparison,
  calculateFeasibility,
  formatMinutesCompact,
  getBroadSubject,
  toLocalDateStr,
} from '../utils/calculations';
import { useBackDismiss } from '../hooks/useBackDismiss';
import { validateTaskInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';

const TASK_TYPES: TaskType[] = [
  'Watch lecture',
  'Study theory',
  'Read NCERT',
  'Prepare notes',
  'Solve questions',
  'Complete DPP',
  'Solve PYQs',
  'Revise chapter',
  'Give chapter test',
  'Analyse mistakes',
];

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function MyDayView() {
  const {
    profile,
    chapters,
    tasks,
    sessions,
    revisions,
    addTask,
    toggleTaskCompletion,
    deleteTask,
    rescheduleTask,
    moveOverdueTasksToBacklog,
    mcqLogs,
    addMcqLog,
    deleteMcqLog,
    subjectTargets,
    updateSubjectTargets,
  } = useApp();

  const todayStr = toLocalDateStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Daily Subject Targets editor state
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetsDraft, setTargetsDraft] = useState<DailySubjectTargets>(subjectTargets);
  React.useEffect(() => {
    setTargetsDraft(subjectTargets);
  }, [subjectTargets]);

  // Daily MCQ Tracker form state
  const [mcqSubject, setMcqSubject] = useState<SubjectName>('Physics');
  const mcqChapterOptions = useMemo(
    () =>
      chapters
        .filter((c) => c.subject === mcqSubject)
        .sort((a, b) => a.classLevel.localeCompare(b.classLevel) || a.order - b.order),
    [chapters, mcqSubject]
  );
  const [mcqChapterId, setMcqChapterId] = useState<string>(mcqChapterOptions[0]?.id || '');
  React.useEffect(() => {
    if (mcqChapterOptions.length > 0 && !mcqChapterOptions.some((c) => c.id === mcqChapterId)) {
      setMcqChapterId(mcqChapterOptions[0].id);
    }
  }, [mcqChapterOptions, mcqChapterId]);
  const [mcqAttempted, setMcqAttempted] = useState('30');
  const [mcqCorrect, setMcqCorrect] = useState('25');
  const [mcqNotes, setMcqNotes] = useState('');
  const [mcqError, setMcqError] = useState<string | null>(null);
  const [availableHours, setAvailableHours] = useState(String(profile.dailyStudyGoalHours));
  const [breakMinutes, setBreakMinutes] = useState('45');

  // Add Task Form State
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
  const selectedChapter = useMemo(
    () => availableChapters.find((c) => c.id === chapterId) || availableChapters[0],
    [availableChapters, chapterId]
  );
  const [topicName, setTopicName] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('Solve questions');
  const [estimatedMinutes, setEstimatedMinutes] = useState('60');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Task completion logging prompt
  const [completingTask, setCompletingTask] = useState<StudyTask | null>(null);
  useBackDismiss(Boolean(completingTask), () => setCompletingTask(null));
  const [logMinutes, setLogMinutes] = useState('60');
  const [logQuestions, setLogQuestions] = useState('0');

  React.useEffect(() => {
    if (availableChapters.length > 0 && !availableChapters.some((c) => c.id === chapterId)) {
      setChapterId(availableChapters[0].id);
    }
  }, [availableChapters, chapterId]);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.date === selectedDate && !t.isBacklog)
        .sort((a, b) => Number(a.completed) - Number(b.completed)),
    [tasks, selectedDate]
  );

  const backlogTasks = useMemo(
    () => tasks.filter((t) => !t.completed && (t.isBacklog || t.date < todayStr)),
    [tasks, todayStr]
  );

  const plannedMinutes = dayTasks.reduce((acc, t) => acc + t.estimatedMinutes, 0);
  const completedCount = dayTasks.filter((t) => t.completed).length;
  const remainingCount = dayTasks.length - completedCount;
  const dailyCompletionPct =
    dayTasks.length > 0 ? Math.round((completedCount / dayTasks.length) * 100) : 0;

  const sessionMinutesSelectedDate = sessions
    .filter((s) => s.date === selectedDate)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const taskActualMinutesSelectedDate = dayTasks
    .filter((t) => t.completed)
    .reduce((acc, t) => acc + (t.actualMinutes || 0), 0);
  const actualStudyMinutes =
    sessionMinutesSelectedDate > 0 ? sessionMinutesSelectedDate : taskActualMinutesSelectedDate;

  const feasibility = useMemo(
    () =>
      calculateFeasibility({
        availableStudyHours: Number(availableHours) || profile.dailyStudyGoalHours,
        plannedBreakMinutes: Number(breakMinutes) || 0,
        todayTasks: dayTasks,
        backlogTasks,
        chapters,
        recentTasks: tasks.filter((t) => t.date < todayStr),
      }),
    [availableHours, profile.dailyStudyGoalHours, breakMinutes, dayTasks, backlogTasks, chapters, tasks, todayStr]
  );

  const comparison = useMemo(
    () =>
      calculateDailyComparison({
        todayStr,
        sessions,
        tasks,
        revisions,
      }),
    [todayStr, sessions, tasks, revisions]
  );

  const recoveryPlan = useMemo(
    () => buildBacklogRecoveryPlan(backlogTasks, todayStr, 90),
    [backlogTasks, todayStr]
  );

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const ch = selectedChapter;
    const est = Number(estimatedMinutes);
    const err = validateTaskInput({
      chapterId: ch?.id || '',
      chapterName: ch?.name || '',
      estimatedMinutes: est,
      date: selectedDate,
    });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    await addTask({
      date: selectedDate,
      classLevel,
      subject,
      chapterId: ch!.id,
      chapterName: ch!.name,
      topicName,
      taskType,
      estimatedMinutes: Math.round(est),
      actualMinutes: 0,
      priority,
      deadline,
      completed: false,
      isBacklog: false,
      originalDate: '',
      notes,
      questionsSolved: 0,
    });
    setTopicName('');
    setNotes('');
  };

  const handleCheckboxClick = (task: StudyTask) => {
    if (task.completed) {
      void toggleTaskCompletion(task.id);
    } else {
      setCompletingTask(task);
      setLogMinutes(String(task.estimatedMinutes));
      setLogQuestions(String(task.questionsSolved || 0));
    }
  };

  const confirmCompleteTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingTask) return;
    await toggleTaskCompletion(
      completingTask.id,
      Math.max(1, Number(logMinutes) || completingTask.estimatedMinutes),
      Math.max(0, Number(logQuestions) || 0)
    );
    setCompletingTask(null);
  };

  const handleApplyRecoveryPlan = async () => {
    for (const bucket of recoveryPlan) {
      for (const task of bucket.tasks) {
        await rescheduleTask(task.id, bucket.date);
      }
    }
  };

  const selectedDateMcqs = useMemo(
    () => mcqLogs.filter((m) => m.date === selectedDate),
    [mcqLogs, selectedDate]
  );
  const totalMcqAttempted = selectedDateMcqs.reduce((acc, m) => acc + m.attempted, 0);
  const totalMcqCorrect = selectedDateMcqs.reduce((acc, m) => acc + m.correct, 0);
  const totalMcqIncorrect = selectedDateMcqs.reduce((acc, m) => acc + m.incorrect, 0);
  const totalMcqAcc =
    totalMcqAttempted > 0 ? Math.round((totalMcqCorrect / totalMcqAttempted) * 100) : 0;

  const subjectTargetStatus = useMemo(() => {
    const minsMap: Record<BroadSubject, number> = { Physics: 0, Chemistry: 0, Biology: 0 };
    const mcqMap: Record<BroadSubject, number> = { Physics: 0, Chemistry: 0, Biology: 0 };
    for (const s of sessions) {
      if (s.date === selectedDate) {
        minsMap[getBroadSubject(s.subject)] += Math.round(s.durationSeconds / 60);
      }
    }
    for (const m of selectedDateMcqs) {
      mcqMap[getBroadSubject(m.subject)] += m.attempted;
    }
    return (['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => {
      const target = subjectTargets[subj];
      return {
        subject: subj,
        doneMins: minsMap[subj],
        targetMins: target.targetMinutes,
        doneMcqs: mcqMap[subj],
        targetMcqs: target.targetMcqs,
      };
    });
  }, [sessions, selectedDate, selectedDateMcqs, subjectTargets]);

  const handleLogMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    const att = Math.round(Number(mcqAttempted) || 0);
    const cor = Math.round(Number(mcqCorrect) || 0);
    if (att < 1) {
      setMcqError('Enter at least 1 attempted MCQ.');
      return;
    }
    if (cor < 0 || cor > att) {
      setMcqError('Correct answers must be between 0 and total attempted.');
      return;
    }
    setMcqError(null);
    const ch = mcqChapterOptions.find((c) => c.id === mcqChapterId);
    await addMcqLog({
      date: selectedDate,
      subject: mcqSubject,
      chapterId: ch?.id || '',
      chapterName: ch?.name || `${mcqSubject} Mixed`,
      attempted: att,
      correct: cor,
      notes: mcqNotes,
    });
    setMcqNotes('');
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateSubjectTargets(targetsDraft);
    setEditingTargets(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Date Switcher + Daily Summary Strip */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#253247] dark:text-slate-100">
              My Day Study Plan
            </h2>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              Plan realistic study blocks, track completion, and carry unfinished work cleanly into backlog
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="myday-date" className="text-xs text-[#788397] dark:text-slate-400">
              Date
            </label>
            <input
              id="myday-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100 dark:border-[#20324D]">
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Planned Hours</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100">
              {(plannedMinutes / 60).toFixed(1)}h
            </p>
          </div>
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Actual Study</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D]">
              {(actualStudyMinutes / 60).toFixed(1)}h
            </p>
          </div>
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Total Tasks</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100">
              {dayTasks.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Completed</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D]">
              {completedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Remaining</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100">
              {remainingCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#788397] dark:text-slate-400">Completion</p>
            <p className="text-lg font-mono font-bold tabular-nums text-[#23395B] dark:text-[#8FB3DF]">
              {dailyCompletionPct}%
            </p>
          </div>
        </div>
      </section>

      {/* Intelligent Daily Feasibility Checker */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Feasibility Checker
              </h3>
              <span
                className={`text-xs font-semibold ${
                  feasibility.verdict === 'Realistic Plan'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : feasibility.verdict === 'Challenging Plan'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {feasibility.verdict}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{feasibility.summary}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                Available Hours
              </label>
              <input
                type="number"
                min="1"
                max="16"
                step="0.5"
                value={availableHours}
                onChange={(e) => setAvailableHours(e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                Breaks (min)
              </label>
              <input
                type="number"
                min="0"
                max="240"
                step="5"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {feasibility.verdict === 'Overloaded Plan' && feasibility.deferSuggestions.length > 0 && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Recommended lower-priority tasks to move to tomorrow:</span>
            </div>
            <div className="space-y-1.5">
              {feasibility.deferSuggestions.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-rose-900 dark:text-rose-200 truncate">
                    {t.chapterName} ({t.taskType} · {t.estimatedMinutes}m · {t.priority} priority)
                  </span>
                  <button
                    type="button"
                    onClick={() => rescheduleTask(t.id, addDays(selectedDate, 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-medium shrink-0"
                  >
                    Move to Tomorrow
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Main Split: Add Task Form + Today's Task List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Daily Task Form */}
        <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Add Study Task
          </h3>
          {formError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
          )}
          <form onSubmit={handleAddTask} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Class
                </label>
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
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Subject
                </label>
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
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Chapter
              </label>
              <select
                value={selectedChapter?.id || ''}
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
                Topic (optional or select)
              </label>
              <input
                type="text"
                list="chapter-topics-list"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Static & Kinetic Friction"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <datalist id="chapter-topics-list">
                {selectedChapter?.topics.map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Task Type
                </label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as TaskType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Est. Time (min)
                </label>
                <input
                  type="number"
                  min="5"
                  max="720"
                  step="5"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Deadline (time/date)
                </label>
                <input
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="e.g. 18:00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Target question count or NCERT pages..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              Add to {selectedDate === todayStr ? 'Today' : selectedDate}
            </button>
          </form>
        </section>

        {/* Daily Task Checklist + Backlog Section */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Tasks for {selectedDate === todayStr ? 'Today' : selectedDate}
              </h3>
              <span className="text-xs font-mono text-[#788397] dark:text-slate-400 tabular-nums">
                {completedCount}/{dayTasks.length} completed
              </span>
            </div>

            {dayTasks.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <p className="text-sm font-medium text-[#253247] dark:text-slate-300">
                  No tasks planned for {selectedDate}
                </p>
                <p className="text-xs text-[#788397] dark:text-slate-400">
                  Use the form on the left or reschedule items from your backlog below.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {dayTasks.map((t) => {
                  const st = getSubjectTheme(t.subject);
                  return (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition-colors ${
                        t.completed
                          ? 'bg-[#E7F3EC]/60 dark:bg-[#13261E]/70 border-[#C9E4D5] dark:border-[#244A39]'
                          : 'bg-[#EEF4FA]/50 dark:bg-[#152437]/70 border-[#CFE0F2]/80 dark:border-[#264160]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleCheckboxClick(t)}
                          aria-label={
                            t.completed
                              ? `Mark ${t.chapterName} ${t.taskType} incomplete`
                              : `Complete ${t.chapterName} ${t.taskType}`
                          }
                          className="mt-0.5 text-slate-400 hover:text-[#548B70] shrink-0"
                        >
                          {t.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-[#548B70] dark:text-[#7CC09D]" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-0.5">
                          <p
                            className={`text-sm font-medium flex items-center gap-2 ${
                              t.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-[#253247] dark:text-slate-100'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                            <span className="truncate">
                              {t.taskType}: {t.chapterName}
                              {t.topicName ? ` — ${t.topicName}` : ''}
                            </span>
                          </p>
                          <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                            Class {t.classLevel} · <span className={st.accentText}>{t.subject}</span> · {t.priority} Priority · Planned{' '}
                            {t.estimatedMinutes}m
                            {t.actualMinutes > 0 ? ` · Actual ${t.actualMinutes}m` : ''}
                            {t.questionsSolved > 0 ? ` · ${t.questionsSolved} Qs` : ''}
                            {t.deadline ? ` · Due ${t.deadline}` : ''}
                          </p>
                          {t.notes && (
                            <p className="text-xs text-[#253247] dark:text-slate-300">{t.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!t.completed && (
                          <button
                            type="button"
                            onClick={() => rescheduleTask(t.id, addDays(selectedDate, 1))}
                            aria-label={`Move ${t.chapterName} to tomorrow`}
                            className="px-2 py-1 rounded-lg text-[11px] font-medium text-[#23395B] dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B2C44]"
                          >
                            Tomorrow
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          aria-label={`Delete task ${t.chapterName}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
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

          {/* Automatic Backlog Management */}
          <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Backlog & Carried-Forward Workload ({backlogTasks.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unfinished tasks are preserved automatically—never auto-deleted or marked done. Total pending:{' '}
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {formatMinutesCompact(backlogTasks.reduce((a, t) => a + t.estimatedMinutes, 0))}
                  </span>
                </p>
              </div>
              {backlogTasks.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void moveOverdueTasksToBacklog()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Sync Overdue
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyRecoveryPlan}
                    className="px-3 py-1.5 rounded-lg bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium whitespace-nowrap"
                  >
                    Auto-Schedule Recovery
                  </button>
                </div>
              )}
            </div>

            {backlogTasks.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                Zero pending backlog tasks. All past tasks are caught up.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {backlogTasks.map((t) => (
                    <div key={t.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {t.taskType}: {t.chapterName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          From {t.originalDate || t.date} · {t.subject} · {t.estimatedMinutes}m · {t.priority}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => rescheduleTask(t.id, todayStr)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium"
                        >
                          Schedule Today
                        </button>
                        <button
                          type="button"
                          onClick={() => rescheduleTask(t.id, addDays(todayStr, 1))}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                        >
                          Tomorrow
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          aria-label={`Remove backlog task ${t.chapterName}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {recoveryPlan.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      Suggested 90m/day Recovery Plan:
                    </p>
                    {recoveryPlan.map((b) => (
                      <p key={b.date} className="text-slate-600 dark:text-slate-400 tabular-nums">
                        {b.date}: {b.tasks.length} task(s) ({formatMinutesCompact(b.totalMinutes)}) —{' '}
                        {b.tasks.map((x) => x.chapterName).join(', ')}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Daily Subject Targets & Daily MCQ Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Subject Targets */}
        <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D]" />
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Daily Subject Targets
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setEditingTargets((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editingTargets ? 'Cancel' : 'Edit Targets'}
            </button>
          </div>

          {editingTargets ? (
            <form onSubmit={handleSaveTargets} className="space-y-3">
              {(['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => (
                <div
                  key={subj}
                  className="p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/80 dark:border-[#243958] space-y-2"
                >
                  <p className="text-xs font-semibold text-[#253247] dark:text-slate-100">{subj}</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                        Target Minutes
                      </label>
                      <input
                        type="number"
                        min="10"
                        max="600"
                        step="10"
                        value={targetsDraft[subj].targetMinutes}
                        onChange={(e) =>
                          setTargetsDraft((prev) => ({
                            ...prev,
                            [subj]: {
                              ...prev[subj],
                              targetMinutes: Math.max(10, Number(e.target.value) || 60),
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#132033] text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                        Target MCQs
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="500"
                        step="5"
                        value={targetsDraft[subj].targetMcqs}
                        onChange={(e) =>
                          setTargetsDraft((prev) => ({
                            ...prev,
                            [subj]: {
                              ...prev[subj],
                              targetMcqs: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#132033] text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                Save Daily Targets
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {subjectTargetStatus.map((row) => {
                const st = getSubjectTheme(row.subject === 'Biology' ? 'Botany' : row.subject);
                const timePct =
                  row.targetMins > 0 ? Math.min(100, Math.round((row.doneMins / row.targetMins) * 100)) : 100;
                const mcqPct =
                  row.targetMcqs > 0 ? Math.min(100, Math.round((row.doneMcqs / row.targetMcqs) * 100)) : 100;
                return (
                  <div
                    key={row.subject}
                    className={`p-3.5 rounded-xl ${st.cardBg} border ${st.border} space-y-2`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#253247] dark:text-slate-100">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} aria-hidden="true" />
                        {row.subject}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-[#788397] dark:text-slate-300">
                        {timePct >= 100 && mcqPct >= 100 ? 'Completed' : 'In Progress'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[11px] tabular-nums">
                      <div>
                        <div className="flex justify-between text-[#788397] dark:text-slate-400 mb-1">
                          <span>Study</span>
                          <span className="font-mono text-[#253247] dark:text-slate-200">
                            {row.doneMins}/{row.targetMins}m
                          </span>
                        </div>
                        <div className="h-1.5 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                          <div className={`h-full ${st.progressBar}`} style={{ width: `${timePct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[#788397] dark:text-slate-400 mb-1">
                          <span>MCQs</span>
                          <span className="font-mono text-[#253247] dark:text-slate-200">
                            {row.doneMcqs}/{row.targetMcqs}
                          </span>
                        </div>
                        <div className="h-1.5 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                          <div className={`h-full ${st.progressBar}`} style={{ width: `${mcqPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Daily MCQ Tracker */}
        <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                Daily MCQ Tracker ({selectedDate === todayStr ? 'Today' : selectedDate})
              </h3>
              <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                Attempted: <span className="font-mono font-semibold text-[#253247] dark:text-slate-200">{totalMcqAttempted}</span> ·{' '}
                Correct: <span className="font-mono font-semibold text-[#548B70] dark:text-[#7CC09D]">{totalMcqCorrect}</span> ·{' '}
                Incorrect: <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{totalMcqIncorrect}</span> ·{' '}
                Accuracy: <span className="font-mono font-semibold text-[#23395B] dark:text-[#8FB3DF]">{totalMcqAcc}%</span>
              </p>
            </div>
          </div>

          {mcqError && <p className="text-xs text-rose-600 dark:text-rose-400">{mcqError}</p>}

          <form onSubmit={handleLogMcq} className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
            <div className="col-span-1 sm:col-span-3">
              <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                Subject
              </label>
              <select
                value={mcqSubject}
                onChange={(e) => setMcqSubject(e.target.value as SubjectName)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-1 sm:col-span-4">
              <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                Chapter
              </label>
              <select
                value={mcqChapterId}
                onChange={(e) => setMcqChapterId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs"
              >
                {mcqChapterOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                Attempted
              </label>
              <input
                type="number"
                min="1"
                max="1000"
                value={mcqAttempted}
                onChange={(e) => setMcqAttempted(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
                required
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] text-[#788397] dark:text-slate-400 mb-1">
                Correct
              </label>
              <input
                type="number"
                min="0"
                max="1000"
                value={mcqCorrect}
                onChange={(e) => setMcqCorrect(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
                required
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <button
                type="submit"
                aria-label="Log MCQ practice"
                className="w-full py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {selectedDateMcqs.length === 0 ? (
            <p className="text-xs text-[#788397] dark:text-slate-400 py-3 text-center">
              No MCQ sets logged for {selectedDate} yet. Log your daily question practice above.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {selectedDateMcqs.map((m) => {
                const st = getSubjectTheme(m.subject);
                const acc = Math.round((m.correct / Math.max(1, m.attempted)) * 100);
                return (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                          {m.chapterName}
                        </p>
                        <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                          <span className={st.accentText}>{m.subject}</span> · {m.attempted} attempted · {m.correct} correct · {m.incorrect} incorrect ·{' '}
                          <span className="font-mono font-semibold text-[#23395B] dark:text-[#8FB3DF]">
                            {acc}% acc
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMcqLog(m.id)}
                      aria-label={`Delete MCQ log for ${m.chapterName}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Daily Comparison Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#1E3A5F] dark:text-emerald-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Daily Progress Comparison
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Metric</th>
                <th className="py-2 px-3 font-medium text-right">Today</th>
                <th className="py-2 px-3 font-medium text-right">Yesterday</th>
                <th className="py-2 px-3 font-medium text-right">7-Day Avg</th>
                <th className="py-2 pl-3 font-medium text-right">30-Day Avg</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums font-mono">
              {[
                { label: 'Study Hours', key: 'studyHours' as const, suffix: 'h' },
                { label: 'Questions Solved', key: 'questionsSolved' as const, suffix: '' },
                { label: 'Tasks Completed', key: 'tasksCompleted' as const, suffix: '' },
                { label: 'Chapters Progressed', key: 'chaptersProgressed' as const, suffix: '' },
                { label: 'Revisions Completed', key: 'revisionsCompleted' as const, suffix: '' },
              ].map((row) => (
                <tr key={row.key}>
                  <td className="py-2.5 pr-4 font-sans font-medium text-slate-800 dark:text-slate-200">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                    {comparison.today[row.key]}
                    {row.suffix}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                    {comparison.yesterday[row.key]}
                    {row.suffix}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                    {comparison.avg7Days[row.key]}
                    {row.suffix}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-slate-600 dark:text-slate-300">
                    {comparison.avg30Days[row.key]}
                    {row.suffix}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete Task Log Modal */}
      {completingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={confirmCompleteTask}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Complete Task
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {completingTask.taskType}: {completingTask.chapterName}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Actual Minutes
                </label>
                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={logMinutes}
                  onChange={(e) => setLogMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Questions Solved
                </label>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  value={logQuestions}
                  onChange={(e) => setLogQuestions(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompletingTask(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium"
              >
                Mark Completed
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
