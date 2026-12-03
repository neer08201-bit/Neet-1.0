import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Save } from 'lucide-react';
import {
  ChapterRecord,
  ClassLevel,
  SubjectName,
  TaskType,
  TimerMode,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import { formatDurationClock, formatMinutesCompact, toLocalDateStr } from '../utils/calculations';
import { dispatchBrowserNotification } from '../utils/notifications';
import { getSubjectTheme } from '../utils/subjectTheme';

interface FocusTimerViewProps {
  preselectedChapter?: ChapterRecord | null;
}

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
const ACTIVITIES: TaskType[] = [
  'Study theory',
  'Watch lecture',
  'Read NCERT',
  'Prepare notes',
  'Solve questions',
  'Complete DPP',
  'Solve PYQs',
  'Revise chapter',
  'Give chapter test',
  'Analyse mistakes',
];

type PomodoroPhase = 'study' | 'short-break' | 'long-break';

export function FocusTimerView({ preselectedChapter }: FocusTimerViewProps) {
  const {
    profile,
    chapters,
    sessions,
    logStudySession,
    notifPrefs,
    notificationPermission,
    focusBreakSecondsToday,
    addFocusBreakSeconds,
  } = useApp();

  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('study');
  const [customMinutes, setCustomMinutes] = useState<number>(profile.preferredSessionMinutes || 50);
  const [focusPresetMinutes, setFocusPresetMinutes] = useState<number>(profile.pomodoroFocusMinutes || 50);

  // Pre-session selection
  const [classLevel, setClassLevel] = useState<ClassLevel>(preselectedChapter?.classLevel || '11');
  const [subject, setSubject] = useState<SubjectName>(preselectedChapter?.subject || 'Physics');
  const filteredChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.classLevel === classLevel && c.subject === subject)
        .sort((a, b) => a.order - b.order),
    [chapters, classLevel, subject]
  );
  const [chapterId, setChapterId] = useState<string>(
    preselectedChapter?.id || filteredChapters[0]?.id || ''
  );
  const activeChapter = useMemo(
    () => filteredChapters.find((c) => c.id === chapterId) || filteredChapters[0],
    [filteredChapters, chapterId]
  );
  const [topicName, setTopicName] = useState('');
  const [activity, setActivity] = useState<TaskType>('Study theory');
  const [sessionNotes, setSessionNotes] = useState('');

  // Timer engine state (paused time never counts toward activeStudySeconds)
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [activeStudySeconds, setActiveStudySeconds] = useState(0);
  const [phaseElapsedSeconds, setPhaseElapsedSeconds] = useState(0);
  const [sessionStartIso, setSessionStartIso] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (preselectedChapter && !hasStarted) {
      setClassLevel(preselectedChapter.classLevel);
      setSubject(preselectedChapter.subject);
      setChapterId(preselectedChapter.id);
    }
  }, [preselectedChapter, hasStarted]);

  useEffect(() => {
    if (filteredChapters.length > 0 && !filteredChapters.some((c) => c.id === chapterId)) {
      setChapterId(filteredChapters[0].id);
    }
  }, [filteredChapters, chapterId]);

  const targetPhaseSeconds = useMemo(() => {
    if (mode === 'stopwatch') return 0;
    if (mode === 'countdown') return Math.max(5, customMinutes) * 60;
    if (pomodoroPhase === 'study') return focusPresetMinutes * 60;
    if (pomodoroPhase === 'short-break') return profile.pomodoroShortBreakMinutes * 60;
    return profile.pomodoroLongBreakMinutes * 60;
  }, [mode, customMinutes, pomodoroPhase, focusPresetMinutes, profile]);

  const pendingBreakSecsRef = useRef(0);

  const flushBreakSeconds = () => {
    if (pendingBreakSecsRef.current > 0) {
      addFocusBreakSeconds(pendingBreakSecsRef.current);
      pendingBreakSecsRef.current = 0;
    }
  };

  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      flushBreakSeconds();
      return;
    }
    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const prev = lastTickRef.current ?? now;
      const deltaSec = Math.max(0, Math.floor((now - prev) / 1000));
      if (deltaSec === 0) return;
      lastTickRef.current = prev + deltaSec * 1000;

      setPhaseElapsedSeconds((p) => p + deltaSec);
      if (mode !== 'pomodoro' || pomodoroPhase === 'study') {
        setActiveStudySeconds((s) => s + deltaSec);
      } else {
        pendingBreakSecsRef.current += deltaSec;
        if (pendingBreakSecsRef.current >= 10) {
          addFocusBreakSeconds(pendingBreakSecsRef.current);
          pendingBreakSecsRef.current = 0;
        }
      }
    }, 500);

    return () => {
      window.clearInterval(interval);
      flushBreakSeconds();
    };
  }, [isRunning, mode, pomodoroPhase, addFocusBreakSeconds]);

  // Stop countdown when target reached and fire push notification if enabled
  useEffect(() => {
    if (!isRunning || mode === 'stopwatch' || targetPhaseSeconds <= 0) return;
    if (phaseElapsedSeconds >= targetPhaseSeconds) {
      setIsRunning(false);
      const isBreak = mode === 'pomodoro' && pomodoroPhase !== 'study';
      const title = isBreak ? 'Break Complete' : 'Focus Session Complete';
      const body = isBreak
        ? 'Your break is over. Ready to resume your NEET study block.'
        : `${activeChapter?.name || 'Study session'} timer finished. Click Complete & Save to log your hours.`;

      setSavedBanner(body);
      if (
        profile.notificationsEnabled &&
        notifPrefs.browserPushEnabled &&
        notifPrefs.focusTimerAlerts &&
        notificationPermission === 'granted'
      ) {
        void dispatchBrowserNotification(
          {
            title,
            body,
            tag: `neet-timer-${mode}-${pomodoroPhase}`,
            page: 'focus',
          },
          import.meta.env.BASE_URL || '/'
        );
      }
    }
  }, [
    isRunning,
    mode,
    pomodoroPhase,
    phaseElapsedSeconds,
    targetPhaseSeconds,
    activeChapter?.name,
    profile.notificationsEnabled,
    notifPrefs.browserPushEnabled,
    notifPrefs.focusTimerAlerts,
    notificationPermission,
  ]);

  const displaySeconds =
    mode === 'stopwatch'
      ? phaseElapsedSeconds
      : Math.max(0, targetPhaseSeconds - phaseElapsedSeconds);

  const handleStartOrResume = () => {
    if (!activeChapter) return;
    if (!hasStarted) {
      setHasStarted(true);
      setSessionStartIso(new Date().toISOString());
    }
    setSavedBanner(null);
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasStarted(false);
    setActiveStudySeconds(0);
    setPhaseElapsedSeconds(0);
    setSessionStartIso(null);
  };

  const handleSwitchPomodoroPhase = (phase: PomodoroPhase) => {
    setIsRunning(false);
    setPomodoroPhase(phase);
    setPhaseElapsedSeconds(0);
  };

  const handleCompleteAndSave = async () => {
    if (!activeChapter || activeStudySeconds < 1) return;
    setIsRunning(false);
    const endIso = new Date().toISOString();
    const startIso = sessionStartIso || endIso;
    const savedSecs = activeStudySeconds;
    const chName = activeChapter.name;

    await logStudySession({
      date: toLocalDateStr(),
      startTime: startIso,
      endTime: endIso,
      durationSeconds: savedSecs,
      classLevel,
      subject,
      chapterId: activeChapter.id,
      chapterName: chName,
      topicName,
      activity,
      mode,
      notes: sessionNotes,
    });

    setSavedBanner(
      `Saved ${formatDurationClock(savedSecs)} for ${chName} (${activity}). Chapter study hours updated.`
    );
    setSessionNotes('');
    handleReset();
  };

  const todayStr = toLocalDateStr();
  const todaySessions = sessions
    .filter((s) => s.date === todayStr)
    .sort((a, b) => b.endTime.localeCompare(a.endTime));
  const todayFocusMinutes = todaySessions.reduce(
    (acc, s) => acc + Math.round(s.durationSeconds / 60),
    0
  );
  const todayAvgSessionMinutes =
    todaySessions.length > 0 ? Math.round(todayFocusMinutes / todaySessions.length) : 0;
  const todayBreakMinutes = Math.round(focusBreakSecondsToday / 60);
  const activeSubjectTheme = getSubjectTheme(activeChapter?.subject || subject);

  const handleSelectPresetMinutes = (mins: number) => {
    if (isRunning) return;
    setFocusPresetMinutes(mins);
    setCustomMinutes(mins);
    setPomodoroPhase('study');
    setPhaseElapsedSeconds(0);
    if (mode === 'stopwatch') setMode('pomodoro');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timer Card */}
        <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-6 space-y-6">
          {/* Mode Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl">
              {([
                { id: 'pomodoro', label: 'Pomodoro' },
                { id: 'countdown', label: 'Countdown' },
                { id: 'stopwatch', label: 'Stopwatch' },
              ] as Array<{ id: TimerMode; label: string }>).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setMode(m.id);
                    setPhaseElapsedSeconds(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    mode === m.id
                      ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                      : 'text-[#788397] dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mode === 'countdown' && (
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="custom-timer-mins" className="text-[#788397] dark:text-slate-400">
                  Minutes
                </label>
                <input
                  id="custom-timer-mins"
                  type="number"
                  min="5"
                  max="240"
                  value={customMinutes}
                  onChange={(e) => {
                    setCustomMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 5)));
                    setPhaseElapsedSeconds(0);
                  }}
                  disabled={isRunning}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] font-mono"
                />
              </div>
            )}

            {mode === 'pomodoro' && (
              <div className="flex items-center gap-1.5">
                {([
                  { id: 'study', label: `Focus (${focusPresetMinutes}m)` },
                  { id: 'short-break', label: `Short (${profile.pomodoroShortBreakMinutes}m)` },
                  { id: 'long-break', label: `Long (${profile.pomodoroLongBreakMinutes}m)` },
                ] as Array<{ id: PomodoroPhase; label: string }>).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSwitchPomodoroPhase(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      pomodoroPhase === p.id
                        ? 'bg-[#E7F3EC] text-[#2E5C47] dark:bg-[#13261E] dark:text-[#7CC09D]'
                        : 'text-[#788397] dark:text-slate-400 hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 25 / 50 / 90m Quick Focus Room Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#788397] dark:text-slate-400 font-medium">Focus Block Presets:</span>
            <div className="flex items-center gap-1.5">
              {[25, 50, 90].map((mins) => {
                const isSelected =
                  mode !== 'stopwatch' &&
                  ((mode === 'pomodoro' && pomodoroPhase === 'study' && focusPresetMinutes === mins) ||
                    (mode === 'countdown' && customMinutes === mins));
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleSelectPresetMinutes(mins)}
                    className={`px-3 py-1 rounded-lg font-mono font-semibold border transition-colors disabled:opacity-50 ${
                      isSelected
                        ? 'bg-[#23395B] text-white border-[#23395B] dark:bg-[#548B70] dark:border-[#548B70]'
                        : 'border-slate-200 dark:border-[#243958] text-[#253247] dark:text-slate-300 hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>

          {/* Digital Clock Display */}
          <div className="py-8 px-4 rounded-2xl bg-gradient-to-br from-[#23395B] to-[#32517C] dark:from-[#0E1B2F] dark:to-[#182B47] border border-[#2D4770]/40 dark:border-[#243958] text-white text-center space-y-2">
            <p className="text-xs font-medium text-[#A8D5BE] inline-flex items-center justify-center gap-2">
              {mode === 'pomodoro' && pomodoroPhase !== 'study' ? (
                'Break Time (does not count toward study hours)'
              ) : activeChapter ? (
                <>
                  <span className={`w-2 h-2 rounded-full ${activeSubjectTheme.dot}`} aria-hidden="true" />
                  <span>
                    {activeChapter.subject} · {activeChapter.name}
                  </span>
                </>
              ) : (
                'Select a chapter to begin'
              )}
            </p>
            <div
              data-testid="timer-display"
              className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums"
            >
              {formatDurationClock(displaySeconds)}
            </div>
            <p className="text-xs text-[#D6E3F3] tabular-nums">
              Recorded active study time: {formatDurationClock(activeStudySeconds)} · Paused time excluded
            </p>
          </div>

          {/* Timer Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStartOrResume}
                disabled={!activeChapter}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {hasStarted ? 'Resume' : 'Start Session'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:opacity-90"
              >
                <Pause className="w-4 h-4" />
                Pause
              </button>
            )}

            <button
              type="button"
              onClick={handleCompleteAndSave}
              disabled={activeStudySeconds < 1 || !activeChapter}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold disabled:opacity-40"
            >
              <Save className="w-4 h-4" />
              Complete & Save
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>

            {mode === 'pomodoro' && pomodoroPhase === 'study' && (
              <button
                type="button"
                onClick={() => handleSwitchPomodoroPhase('short-break')}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Coffee className="w-4 h-4" />
                Take Break
              </button>
            )}
          </div>

          {savedBanner && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
              {savedBanner}
            </div>
          )}
        </section>

        {/* Session Configuration Card */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Session Context
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select class, subject, chapter, topic, and activity before starting
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Class</label>
                <select
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                  disabled={hasStarted}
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
                  disabled={hasStarted}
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
                value={activeChapter?.id || ''}
                onChange={(e) => setChapterId(e.target.value)}
                disabled={hasStarted}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {filteredChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Topic</label>
              <input
                type="text"
                list="focus-topic-suggestions"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="Optional topic focus..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <datalist id="focus-topic-suggestions">
                {activeChapter?.topics.map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Study Activity
              </label>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value as TaskType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {ACTIVITIES.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Session Notes (What was studied)
              </label>
              <textarea
                rows={3}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Key concepts covered, questions attempted, or doubts to revisit..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Focus Room Statistics Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Focus Time Today', value: formatMinutesCompact(todayFocusMinutes), sub: `${todaySessions.length} completed blocks` },
          { label: 'Break Tracked Today', value: formatMinutesCompact(todayBreakMinutes), sub: 'Pomodoro breaks' },
          { label: 'Avg Session Length', value: formatMinutesCompact(todayAvgSessionMinutes), sub: 'Today average' },
          { label: 'All-Time Sessions', value: `${sessions.length}`, sub: 'Logged study blocks' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4"
          >
            <p className="text-xs text-[#788397] dark:text-slate-400">{stat.label}</p>
            <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
              {stat.value}
            </p>
            <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5">{stat.sub}</p>
          </div>
        ))}
      </section>

      {/* Today's Session Log */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Today&apos;s Recorded Study Sessions ({todaySessions.length})
          </h3>
          <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
            Total:{' '}
            {formatMinutesCompact(todayFocusMinutes)}
          </span>
        </div>

        {todaySessions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
            No focus sessions saved today yet. Start the timer above and click Complete & Save when finished.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {todaySessions.map((s) => (
              <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {s.chapterName} · {s.activity}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Class {s.classLevel} · {s.subject}
                    {s.topicName ? ` · ${s.topicName}` : ''} · {s.mode}
                    {s.notes ? ` · ${s.notes}` : ''}
                  </p>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                  {formatDurationClock(s.durationSeconds)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
