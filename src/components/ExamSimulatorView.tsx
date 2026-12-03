import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid3X3,
  Play,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  BroadSubject,
  ExamAttempt,
  ExamQuestionItem,
  ExamSimMode,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import { NEET_PRACTICE_QUESTIONS } from '../data/examQuestions';
import {
  getQuestionPaletteState,
  scoreExamSubmission,
  selectExamQuestions,
} from '../utils/examEngine';
import { getSubjectTheme } from '../utils/subjectTheme';
import { toLocalDateStr } from '../utils/calculations';
import { useBackDismiss } from '../hooks/useBackDismiss';

type SimStage = 'setup' | 'active' | 'summary';

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ExamSimulatorView() {
  const { examAttempts, addExamAttempt, addTestRecord, addBookmark, bookmarks } = useApp();

  const [stage, setStage] = useState<SimStage>('setup');
  const [selectedMode, setSelectedMode] = useState<ExamSimMode>('quick15');
  const [subjectFilter, setSubjectFilter] = useState<BroadSubject>('Physics');

  // Active exam state
  const [questions, setQuestions] = useState<ExamQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedIds, setMarkedIds] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [totalDurationSec, setTotalDurationSec] = useState(900);
  const [remainingSec, setRemainingSec] = useState(900);
  const [paletteOpenMobile, setPaletteOpenMobile] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  useBackDismiss(paletteOpenMobile || confirmSubmitOpen, () => {
    setPaletteOpenMobile(false);
    setConfirmSubmitOpen(false);
  });

  // Summary state
  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [savedToTests, setSavedToTests] = useState(false);
  const [showReview, setShowReview] = useState(true);
  const [bookmarkFeedbackId, setBookmarkFeedbackId] = useState<string | null>(null);

  const finalizeExam = React.useCallback(() => {
    const title =
      selectedMode === 'quick15'
        ? 'NEET Quick Mixed Drill'
        : selectedMode === 'subject45'
          ? `NEET ${subjectFilter} Practice`
          : 'NEET Full Practice Simulation';
    const timeTaken = Math.max(1, totalDurationSec - remainingSec);
    const result = scoreExamSubmission({
      title,
      mode: selectedMode,
      questions,
      answers,
      timeTakenSeconds: timeTaken,
      date: toLocalDateStr(),
    });
    addExamAttempt(result);
    setLastAttempt(result);
    setConfirmSubmitOpen(false);
    setPaletteOpenMobile(false);
    setSavedToTests(false);
    setStage('summary');
  }, [selectedMode, subjectFilter, totalDurationSec, remainingSec, questions, answers, addExamAttempt]);

  // Countdown tick during active exam
  useEffect(() => {
    if (stage !== 'active') return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage === 'active' && remainingSec === 0) {
      finalizeExam();
    }
  }, [stage, remainingSec, finalizeExam]);

  const startExam = () => {
    const picked = selectExamQuestions({
      pool: NEET_PRACTICE_QUESTIONS,
      mode: selectedMode,
      subjectFilter,
    });
    const durSec =
      selectedMode === 'full_mock'
        ? 60 * 60
        : Math.max(10 * 60, picked.length * 75);
    setQuestions(picked);
    setAnswers({});
    setMarkedIds({});
    setCurrentIdx(0);
    setTotalDurationSec(durSec);
    setRemainingSec(durSec);
    setConfirmSubmitOpen(false);
    setPaletteOpenMobile(false);
    setLastAttempt(null);
    setSavedToTests(false);
    setStage('active');
  };

  const counts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let answeredMarked = 0;
    for (const q of questions) {
      const state = getQuestionPaletteState(answers[q.id], Boolean(markedIds[q.id]));
      if (state === 'answered') answered += 1;
      else if (state === 'marked') marked += 1;
      else if (state === 'answered_marked') answeredMarked += 1;
    }
    const totalAnswered = answered + answeredMarked;
    const unanswered = questions.length - totalAnswered;
    return { answered, marked, answeredMarked, totalAnswered, unanswered };
  }, [questions, answers, markedIds]);

  const currentQuestion = questions[currentIdx] || null;

  const handleBookmarkQuestion = (q: ExamQuestionItem) => {
    const alreadyBookmarked = bookmarks.some(
      (bookmark) =>
        bookmark.chapterId === q.chapterId &&
        bookmark.questionText.trim().toLowerCase() === q.prompt.trim().toLowerCase()
    );
    if (alreadyBookmarked) return false;

    const saved = addBookmark({
      classLevel: q.classLevel,
      subject: q.subject,
      chapterId: q.chapterId,
      chapterName: q.chapterName,
      questionText: q.prompt,
      answerOrSolution: `${q.options[q.correctIndex]} — ${q.explanation}`,
      source: 'Exam Practice',
      note: 'Saved from NEET Exam Simulator',
    });
    if (saved) {
      setBookmarkFeedbackId(q.id);
      window.setTimeout(() => setBookmarkFeedbackId(null), 1800);
    }
    return saved;
  };

  const handleSaveResultToTests = async () => {
    if (!lastAttempt || savedToTests) return;
    await addTestRecord({
      testCategory: 'chapter',
      testName: lastAttempt.title,
      date: lastAttempt.date,
      classLevel: 'All',
      subject:
        lastAttempt.mode === 'subject45' && (subjectFilter === 'Physics' || subjectFilter === 'Chemistry')
          ? subjectFilter
          : 'Full Syllabus',
      chapterId: '',
      chapterName: 'Exam Simulation',
      physicsMarks: lastAttempt.subjectBreakdown.Physics.score,
      chemistryMarks: lastAttempt.subjectBreakdown.Chemistry.score,
      biologyMarks: lastAttempt.subjectBreakdown.Biology.score,
      marksObtained: lastAttempt.score,
      maxMarks: lastAttempt.maxMarks,
      correctAnswers: lastAttempt.correctCount,
      incorrectAnswers: lastAttempt.incorrectCount,
      unattempted: lastAttempt.unattemptedCount,
      timeTakenMinutes: Math.max(1, Math.round(lastAttempt.timeTakenSeconds / 60)),
      notes: `Exam Simulator (${lastAttempt.accuracyPct}% accuracy, ${lastAttempt.avgSecondsPerQuestion}s/Q)`,
    });
    setSavedToTests(true);
  };

  if (stage === 'setup') {
    const previewCount = selectExamQuestions({
      pool: NEET_PRACTICE_QUESTIONS,
      mode: selectedMode,
      subjectFilter,
    }).length;
    const previewMinutes = selectedMode === 'full_mock' ? 60 : Math.round((previewCount * 75) / 60);

    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#23395B] dark:text-white">
              NEET Timed Exam Simulator
            </h2>
            <p className="text-xs sm:text-sm text-[#788397] dark:text-slate-400">
              Practice under real NTA exam rules: <span className="font-mono font-semibold text-[#548B70] dark:text-[#7CC09D]">+4</span> for correct answer,{' '}
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">−1</span> for incorrect answer,{' '}
              <span className="font-mono font-semibold">0</span> for unattempted questions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                {
                  id: 'quick15' as ExamSimMode,
                  title: 'Quick Mixed Drill',
                  meta: '12 Questions · 15 Minutes',
                  desc: 'Balanced 3 Physics + 3 Chemistry + 3 Botany + 3 Zoology speed practice.',
                },
                {
                  id: 'subject45' as ExamSimMode,
                  title: 'Subject Focus Exam',
                  meta: `${subjectFilter === 'Biology' ? 24 : 12} Questions · ${subjectFilter === 'Biology' ? 30 : 15} Minutes`,
                  desc: 'Focused timed section for Physics, Chemistry, or Biology mastery.',
                },
                {
                  id: 'full_mock' as ExamSimMode,
                  title: 'Full Practice Simulation',
                  meta: '48 Questions · 60 Minutes',
                  desc: 'Complete 4-subject mock paper with 192 max marks and full P/C/B report.',
                },
              ]
            ).map((opt) => {
              const active = selectedMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMode(opt.id)}
                  className={`text-left p-4 rounded-2xl border transition-colors space-y-2 ${
                    active
                      ? 'bg-[#EEF4FA] dark:bg-[#162742] border-[#23395B] dark:border-[#7CC09D]'
                      : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/80 dark:border-[#243958]'
                  }`}
                >
                  <p className="font-display text-base font-bold text-[#23395B] dark:text-white">
                    {opt.title}
                  </p>
                  <p className="text-xs font-mono font-semibold text-[#548B70] dark:text-[#7CC09D]">
                    {opt.meta}
                  </p>
                  <p className="text-xs text-[#788397] dark:text-slate-400 leading-relaxed">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedMode === 'subject45' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-[#788397] dark:text-slate-400">
                Select Subject:
              </span>
              {(['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    subjectFilter === subj
                      ? 'bg-[#23395B] dark:bg-[#548B70] text-white border-transparent'
                      : 'bg-white dark:bg-[#0B1526] text-[#253247] dark:text-slate-200 border-slate-200 dark:border-[#243958]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-[#20324D]">
            <div className="text-xs text-[#788397] dark:text-slate-400 font-mono">
              Paper: <strong className="text-[#253247] dark:text-slate-200">{previewCount} Qs</strong> · Max Marks:{' '}
              <strong className="text-[#253247] dark:text-slate-200">{previewCount * 4}</strong> · Time:{' '}
              <strong className="text-[#253247] dark:text-slate-200">{previewMinutes} min</strong>
            </div>

            <button
              type="button"
              onClick={startExam}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              <Play className="w-4 h-4" />
              Start Timed Exam
            </button>
          </div>
        </section>

        {/* Recent Exam Simulator History */}
        <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Recent Simulated Exam Attempts ({examAttempts.length})
          </h3>
          {examAttempts.length === 0 ? (
            <p className="text-xs text-[#788397] dark:text-slate-400 py-4">
              No exam simulations submitted yet. Start a timed practice exam above.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {examAttempts.slice(0, 6).map((a) => (
                <div key={a.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                      {a.title}
                    </p>
                    <p className="text-xs text-[#788397] dark:text-slate-400">
                      {a.date} · {a.correctCount} correct · {a.incorrectCount} wrong · {a.unattemptedCount} skipped · {a.avgSecondsPerQuestion}s/Q
                    </p>
                  </div>
                  <div className="text-left sm:text-right font-mono tabular-nums">
                    <p className="text-sm font-bold text-[#23395B] dark:text-[#7CC09D]">
                      {a.score} / {a.maxMarks}
                    </p>
                    <p className="text-[11px] text-[#788397] dark:text-slate-400">
                      {a.accuracyPct}% accuracy
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (stage === 'summary' && lastAttempt) {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#548B70] dark:text-[#7CC09D]">
                Exam Submitted · {lastAttempt.date}
              </p>
              <h2 className="font-display text-xl font-bold text-[#23395B] dark:text-white mt-0.5">
                {lastAttempt.title} — Result Summary
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savedToTests}
                onClick={handleSaveResultToTests}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#548B70] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savedToTests ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {savedToTests ? 'Saved to Tests Log' : 'Save Result to Tests'}
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Exam
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#EEF4FA] dark:bg-[#152437] border border-[#CFE0F2] dark:border-[#264160]">
              <p className="text-xs text-[#5276A7] dark:text-[#8FB3DF]">NEET Score (+4/−1)</p>
              <p className="text-2xl font-mono font-bold tabular-nums text-[#23395B] dark:text-white mt-1">
                {lastAttempt.score} / {lastAttempt.maxMarks}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#E7F3EC] dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39]">
              <p className="text-xs text-[#2E5C47] dark:text-[#7CC09D]">Accuracy</p>
              <p className="text-2xl font-mono font-bold tabular-nums text-[#2E5C47] dark:text-[#7CC09D] mt-1">
                {lastAttempt.accuracyPct}%
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200 dark:border-[#243958]">
              <p className="text-xs text-[#788397] dark:text-slate-400">Responses</p>
              <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                {lastAttempt.correctCount}✓ · {lastAttempt.incorrectCount}✗ · {lastAttempt.unattemptedCount}—
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200 dark:border-[#243958]">
              <p className="text-xs text-[#788397] dark:text-slate-400">Time &amp; Pace</p>
              <p className="text-lg font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                {formatClock(lastAttempt.timeTakenSeconds)} ({lastAttempt.avgSecondsPerQuestion}s/Q)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => {
              const sb = lastAttempt.subjectBreakdown[subj];
              if (sb.maxMarks === 0) return null;
              return (
                <div
                  key={subj}
                  className="p-3.5 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/80 dark:border-[#243958] flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#253247] dark:text-slate-100">{subj}</p>
                    <p className="text-[11px] text-[#788397] dark:text-slate-400">
                      {sb.correct} correct · {sb.incorrect} wrong · {sb.unattempted} skipped
                    </p>
                  </div>
                  <p className="font-mono font-bold text-sm text-[#23395B] dark:text-[#7CC09D]">
                    {sb.score}/{sb.maxMarks}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Question Review */}
        <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
              Answer Key &amp; Explanations ({questions.length} Questions)
            </h3>
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
            >
              {showReview ? 'Hide Solutions' : 'Show Solutions'}
            </button>
          </div>

          {showReview && (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {questions.map((q, i) => {
                const picked = answers[q.id];
                const isCorrect = picked === q.correctIndex;
                const isUnattempted = picked === undefined;
                const alreadyBookmarked = bookmarks.some(
                  (b) => b.chapterId === q.chapterId && b.questionText.toLowerCase() === q.prompt.toLowerCase()
                );

                return (
                  <div key={q.id} className="py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-medium text-[#788397] dark:text-slate-400">
                          Q{i + 1} · {q.subject} · {q.chapterName} ·{' '}
                          <span
                            className={`font-semibold ${
                              isUnattempted
                                ? 'text-slate-500'
                                : isCorrect
                                  ? 'text-[#548B70] dark:text-[#7CC09D]'
                                  : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isUnattempted ? 'Unattempted (0)' : isCorrect ? 'Correct (+4)' : 'Incorrect (−1)'}
                          </span>
                        </p>
                        <p className="text-sm font-medium text-[#253247] dark:text-slate-100">
                          {q.prompt}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBookmarkQuestion(q)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs shrink-0 ${
                          alreadyBookmarked || bookmarkFeedbackId === q.id
                            ? 'border-[#548B70] text-[#548B70] dark:text-[#7CC09D]'
                            : 'border-slate-200 dark:border-[#243958] text-slate-500'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        {alreadyBookmarked || bookmarkFeedbackId === q.id ? 'Saved' : 'Bookmark'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isOptCorrect = optIdx === q.correctIndex;
                        const isOptPicked = optIdx === picked;
                        return (
                          <div
                            key={optIdx}
                            className={`px-3 py-2 rounded-lg border ${
                              isOptCorrect
                                ? 'bg-[#E7F3EC] dark:bg-[#13261E] border-[#548B70] text-[#2E5C47] dark:text-[#7CC09D] font-semibold'
                                : isOptPicked
                                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-700 dark:text-rose-300'
                                  : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/70 dark:border-[#243958] text-[#253247] dark:text-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}. {opt}
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-[#788397] dark:text-slate-400">
                      <strong className="text-[#253247] dark:text-slate-200">Explanation: </strong>
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Active Timed Exam Screen
  const paletteGrid = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 text-[11px] text-[#788397] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-[#548B70]" /> Answered ({counts.totalAnswered})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-slate-200 dark:bg-[#1B2C44]" /> Unanswered ({counts.unanswered})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-amber-500" /> Review ({counts.marked})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-[#23395B] ring-2 ring-amber-400" /> Ans+Rev ({counts.answeredMarked})
        </span>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-6 gap-2">
        {questions.map((q, idx) => {
          const st = getQuestionPaletteState(answers[q.id], Boolean(markedIds[q.id]));
          const isCur = idx === currentIdx;
          const colorCls =
            st === 'answered'
              ? 'bg-[#548B70] text-white border-[#548B70]'
              : st === 'answered_marked'
                ? 'bg-[#23395B] text-white border-amber-400 ring-2 ring-amber-400'
                : st === 'marked'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-[#F6F8FB] dark:bg-[#0B1526] text-[#253247] dark:text-slate-300 border-slate-300 dark:border-[#243958]';

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIdx(idx);
                setPaletteOpenMobile(false);
              }}
              aria-label={`Jump to question ${idx + 1}`}
              className={`h-9 rounded-lg border text-xs font-mono font-bold transition-transform ${colorCls} ${
                isCur ? 'ring-2 ring-offset-2 ring-[#23395B] dark:ring-[#7CC09D] dark:ring-offset-[#132033]' : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Exam Control Bar */}
      <header className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            data-testid="exam-countdown-timer"
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono text-sm font-bold tabular-nums ${
              remainingSec <= 120
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                : 'bg-[#EEF4FA] dark:bg-[#152437] text-[#23395B] dark:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            {formatClock(remainingSec)}
          </div>
          <div className="text-xs text-[#788397] dark:text-slate-400">
            <span className="font-semibold text-[#253247] dark:text-slate-100">
              {counts.totalAnswered}
            </span>{' '}
            answered · <span className="font-semibold">{counts.unanswered}</span> unanswered
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpenMobile(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-semibold"
          >
            <Grid3X3 className="w-4 h-4" />
            Palette
          </button>
          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
          >
            Submit Exam
          </button>
        </div>
      </header>

      {/* Main Split: Question Area + Desktop Question Palette */}
      {currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-8 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#20324D]">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${getSubjectTheme(currentQuestion.subject).dot}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[#23395B] dark:text-slate-200">
                  Question {currentIdx + 1} of {questions.length} · {currentQuestion.subject} ·{' '}
                  {currentQuestion.chapterName}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleBookmarkQuestion(currentQuestion)}
                disabled={bookmarks.some((bookmark) =>
                  bookmark.chapterId === currentQuestion.chapterId &&
                  bookmark.questionText.trim().toLowerCase() === currentQuestion.prompt.trim().toLowerCase()
                )}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline disabled:cursor-default disabled:opacity-70"
              >
                <Bookmark className="w-3.5 h-3.5" />
                {bookmarks.some((bookmark) =>
                  bookmark.chapterId === currentQuestion.chapterId &&
                  bookmark.questionText.trim().toLowerCase() === currentQuestion.prompt.trim().toLowerCase()
                ) || bookmarkFeedbackId === currentQuestion.id ? 'Saved' : 'Bookmark'}
              </button>
            </div>

            <p className="text-base font-medium text-[#253247] dark:text-slate-100 leading-relaxed">
              {currentQuestion.prompt}
            </p>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const selected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                    }
                    className={`w-full text-left min-h-[46px] px-4 py-3 rounded-xl border text-sm flex items-start gap-3 transition-colors ${
                      selected
                        ? 'bg-[#EEF4FA] dark:bg-[#162742] border-[#23395B] dark:border-[#7CC09D] font-semibold text-[#23395B] dark:text-white'
                        : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/80 dark:border-[#243958] text-[#253247] dark:text-slate-200 hover:border-[#5276A7]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-mono font-bold ${
                        selected
                          ? 'bg-[#23395B] dark:bg-[#548B70] text-white'
                          : 'bg-white dark:bg-[#132033] border border-slate-300 dark:border-[#243958] text-[#788397]'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100 dark:border-[#20324D]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#788397] dark:text-slate-300"
                >
                  Clear Response
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarkedIds((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }));
                    if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    markedIds[currentQuestion.id]
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-[#243958] text-[#253247] dark:text-slate-200'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {markedIds[currentQuestion.id] ? 'Unmark Review' : 'Mark for Review & Next'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-semibold disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#548B70] text-white text-xs font-semibold"
                  >
                    Finish &amp; Submit
                  </button>
                )}
              </div>
            </div>
          </section>

          <aside className="hidden lg:block lg:col-span-4 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#23395B] dark:text-white">
              Question Palette
            </h3>
            {paletteGrid}
          </aside>
        </div>
      )}

      {/* Mobile Question Palette Drawer */}
      {paletteOpenMobile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exam question palette"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs lg:hidden flex items-end sm:items-center justify-center p-3"
        >
          <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#243752] rounded-2xl w-full max-w-md p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#23395B] dark:text-white">
                Question Palette
              </h3>
              <button
                type="button"
                onClick={() => setPaletteOpenMobile(false)}
                aria-label="Close question palette"
                className="p-1.5 rounded-lg text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {paletteGrid}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exam-submit-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#243752] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 id="exam-submit-title" className="font-display text-lg font-bold text-[#23395B] dark:text-white">
              Submit Exam Now?
            </h3>
            <div className="p-3.5 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200 dark:border-[#243958] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#788397] dark:text-slate-400">Answered</span>
                <span className="font-mono font-bold text-[#548B70] dark:text-[#7CC09D]">
                  {counts.totalAnswered} / {questions.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#788397] dark:text-slate-400">Unanswered</span>
                <span className="font-mono font-bold">{counts.unanswered}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#788397] dark:text-slate-400">Marked for Review</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {counts.marked + counts.answeredMarked}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-semibold"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={finalizeExam}
                className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                Confirm &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
