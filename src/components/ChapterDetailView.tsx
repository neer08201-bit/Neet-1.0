import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  ClipboardCheck,
  Save,
  X,
} from 'lucide-react';
import {
  ChapterChecklist,
  ChapterDifficulty,
  ChapterRecord,
  ChapterStatus,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  calculateChapterCompletion,
  calculateChapterReadiness,
  calculateChecklistSubscores,
  calculateTestAccuracy,
  calculateTestPercentage,
  formatMinutesCompact,
  toLocalDateStr,
} from '../utils/calculations';
import { validateTestInput } from '../utils/validation';
import { ProgressRing } from './Charts';
import { getSubjectTheme } from '../utils/subjectTheme';

interface ChapterDetailViewProps {
  chapter: ChapterRecord;
  onBack: () => void;
  onStartFocusForChapter: (chapter: ChapterRecord) => void;
}

const THEORY_ITEMS: Array<{ key: keyof ChapterChecklist; label: string }> = [
  { key: 'theoryCompleted', label: 'Theory completed' },
  { key: 'lectureWatched', label: 'Lecture watched' },
  { key: 'notesPrepared', label: 'Notes prepared' },
  { key: 'ncertRead', label: 'NCERT read' },
];

const PRACTICE_ITEMS: Array<{ key: keyof ChapterChecklist; label: string }> = [
  { key: 'basicQuestions', label: 'Basic questions' },
  { key: 'moduleQuestions', label: 'Module questions' },
  { key: 'ncertQuestions', label: 'NCERT questions' },
  { key: 'dppQuestions', label: 'DPP questions' },
  { key: 'pyqQuestions', label: 'Previous Year Questions (PYQs)' },
  { key: 'additionalPractice', label: 'Additional practice' },
];

const REVISION_ITEMS: Array<{ key: keyof ChapterChecklist; label: string }> = [
  { key: 'revision1', label: 'First revision' },
  { key: 'revision2', label: 'Second revision' },
  { key: 'revision3', label: 'Third revision' },
  { key: 'finalRevision', label: 'Final revision' },
];

export function ChapterDetailView({
  chapter,
  onBack,
  onStartFocusForChapter,
}: ChapterDetailViewProps) {
  const {
    tests,
    resources,
    revisions,
    updateChapterChecklist,
    toggleChapterTopic,
    addChapterTopic,
    renameChapterTopic,
    deleteChapterTopic,
    updateChapterStatus,
    updateChapterMeta,
    scheduleRevisionsForChapter,
    addTestRecord,
  } = useApp();

  const [newTopic, setNewTopic] = useState('');
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicName, setEditingTopicName] = useState('');
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaName, setMetaName] = useState(chapter.name);
  const [metaHours, setMetaHours] = useState(String(chapter.estimatedHours));
  const [metaDiff, setMetaDiff] = useState<ChapterDifficulty>(chapter.difficulty);

  // Chapter Test form state
  const [showTestForm, setShowTestForm] = useState(false);
  const [testName, setTestName] = useState(`${chapter.name} Unit Test`);
  const [maxMarks, setMaxMarks] = useState('180');
  const [marksObtained, setMarksObtained] = useState('');
  const [correctAns, setCorrectAns] = useState('');
  const [incorrectAns, setIncorrectAns] = useState('');
  const [unattemptedAns, setUnattemptedAns] = useState('0');
  const [timeTaken, setTimeTaken] = useState('45');
  const [testError, setTestError] = useState<string | null>(null);
  const [revSuccess, setRevSuccess] = useState<string | null>(null);

  React.useEffect(() => {
    setMetaName(chapter.name);
    setMetaHours(String(chapter.estimatedHours));
    setMetaDiff(chapter.difficulty);
    setTestName(`${chapter.name} Unit Test`);
    setEditingMeta(false);
    setEditingTopicId(null);
    setShowTestForm(false);
  }, [chapter.id, chapter.name, chapter.estimatedHours, chapter.difficulty]);

  const subjectTheme = getSubjectTheme(chapter.subject);
  const completion = calculateChapterCompletion(chapter);
  const sub = calculateChecklistSubscores(chapter);
  const readiness = calculateChapterReadiness(chapter, tests);
  const chapterTests = tests
    .filter((t) => t.testCategory === 'chapter' && t.chapterId === chapter.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const chapterRevisions = revisions.filter((r) => r.chapterId === chapter.id);
  const chapterResources = resources.filter((r) => r.chapterId === chapter.id);

  const avgAccuracy =
    chapterTests.length > 0
      ? Math.round(
          chapterTests.reduce(
            (acc, t) => acc + calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers),
            0
          ) / chapterTests.length
        )
      : 0;

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateChapterMeta(chapter.id, {
      name: metaName,
      estimatedHours: Number(metaHours),
      difficulty: metaDiff,
    });
    setEditingMeta(false);
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    await addChapterTopic(chapter.id, newTopic);
    setNewTopic('');
  };

  const handleLogChapterTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      testName,
      maxMarks: Number(maxMarks),
      marksObtained: Number(marksObtained),
      correctAnswers: Number(correctAns) || 0,
      incorrectAnswers: Number(incorrectAns) || 0,
      unattempted: Number(unattemptedAns) || 0,
    };
    const err = validateTestInput(payload);
    if (err) {
      setTestError(err);
      return;
    }
    setTestError(null);
    await addTestRecord({
      testCategory: 'chapter',
      testName: payload.testName.trim(),
      date: toLocalDateStr(),
      classLevel: chapter.classLevel,
      subject: chapter.subject,
      chapterId: chapter.id,
      chapterName: chapter.name,
      physicsMarks: chapter.subject === 'Physics' ? payload.marksObtained : 0,
      chemistryMarks: chapter.subject === 'Chemistry' ? payload.marksObtained : 0,
      biologyMarks:
        chapter.subject === 'Botany' || chapter.subject === 'Zoology'
          ? payload.marksObtained
          : 0,
      marksObtained: payload.marksObtained,
      maxMarks: payload.maxMarks,
      correctAnswers: payload.correctAnswers,
      incorrectAnswers: payload.incorrectAnswers,
      unattempted: payload.unattempted,
      timeTakenMinutes: Number(timeTaken) || 45,
      notes: '',
    });
    setMarksObtained('');
    setCorrectAns('');
    setIncorrectAns('');
    setShowTestForm(false);
  };

  const handleScheduleRevision = async () => {
    await scheduleRevisionsForChapter(chapter.id, 'Full chapter review');
    setRevSuccess('Scheduled spaced revisions (Day 1, 3, 7, 14, 30 based on your intervals).');
    setTimeout(() => setRevSuccess(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Back & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {chapter.subject}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditingMeta((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Chapter
          </button>
          <button
            type="button"
            onClick={() => onStartFocusForChapter(chapter)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium hover:opacity-90"
          >
            <Clock className="w-3.5 h-3.5" />
            Study Now
          </button>
        </div>
      </div>

      {/* Chapter Header & Status Card */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5">
        {editingMeta ? (
          <form onSubmit={handleSaveMeta} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Chapter Name
                </label>
                <input
                  type="text"
                  value={metaName}
                  onChange={(e) => setMetaName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Est. Hours
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={metaHours}
                    onChange={(e) => setMetaHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={metaDiff}
                    onChange={(e) => setMetaDiff(e.target.value as ChapterDifficulty)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium"
              >
                <Save className="w-3.5 h-3.5" />
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${subjectTheme.dot}`} aria-hidden="true" />
                <span className={`font-semibold ${subjectTheme.accentText}`}>
                  Class {chapter.classLevel} · {chapter.subject}
                </span>
                <span className="text-[#788397] dark:text-slate-400">· {chapter.difficulty}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#253247] dark:text-slate-100">
                {chapter.name}
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                Last studied: {chapter.lastStudiedDate || 'Not yet'} · Next revision:{' '}
                {chapter.nextRevisionDate || 'Unscheduled'}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <ProgressRing percentage={completion} size={68} strokeWidth={6} />
              <div className="space-y-1.5">
                <label
                  htmlFor="chapter-status-select"
                  className="block text-xs text-slate-500 dark:text-slate-400"
                >
                  Chapter Status
                </label>
                <select
                  id="chapter-status-select"
                  value={chapter.status}
                  onChange={(e) => updateChapterStatus(chapter.id, e.target.value as ChapterStatus)}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-slate-100"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Time Spent / Est.</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatMinutesCompact(chapter.studyMinutes)} / {chapter.estimatedHours}h
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Theory</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {sub.theoryPct}%
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Practice</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {sub.practicePct}% ({chapter.questionsSolved} Qs)
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">PYQs / NCERT</p>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {sub.pyqDone ? 'PYQ Done' : 'PYQ Pending'} · {sub.ncertDone ? 'NCERT Done' : 'NCERT Pending'}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Revision</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {sub.revisionPct}%
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Test Accuracy</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {chapterTests.length > 0 ? `${avgAccuracy}%` : 'No tests'}
            </p>
          </div>
        </div>
      </section>

      {/* Chapter Readiness Score (25% Theory, 25% Practice, 20% Revision, 30% Test) */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
              Chapter Readiness Score
            </h3>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              Internal preparation indicator (25% Theory · 25% Practice · 20% Revision · 30% Tests). Not an official NEET score prediction.
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-3xl font-mono font-bold tabular-nums text-[#23395B] dark:text-[#7CC09D]">
              {readiness.total}
            </span>
            <span className="text-sm font-mono text-[#788397] dark:text-slate-400">/100</span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Theory (max 25)', score: readiness.theoryScore, max: 25 },
            { label: 'Question Practice (max 25)', score: readiness.practiceScore, max: 25 },
            { label: 'Revision (max 20)', score: readiness.revisionScore, max: 20 },
            {
              label: 'Test Performance (max 30)',
              score: readiness.testScore,
              max: 30,
              hint: readiness.hasTests ? undefined : 'Log a chapter test',
            },
          ].map((comp) => (
            <div
              key={comp.label}
              className={`p-3 rounded-xl ${subjectTheme.cardBg} border ${subjectTheme.border} space-y-1.5`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#253247] dark:text-slate-300">{comp.label}</span>
                <span className="font-mono font-semibold tabular-nums text-[#253247] dark:text-slate-100">
                  {comp.score}/{comp.max}
                </span>
              </div>
              <div className="h-1.5 bg-white/80 dark:bg-[#0B1526]/60 rounded-full overflow-hidden">
                <div
                  className={`h-full ${subjectTheme.progressBar} rounded-full`}
                  style={{ width: `${Math.round((comp.score / comp.max) * 100)}%` }}
                />
              </div>
              {comp.hint && <p className="text-[11px] text-[#788397] dark:text-slate-400">{comp.hint}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Checklists: THEORY, QUESTION PRACTICE, REVISION */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: 'Theory', pct: sub.theoryPct, items: THEORY_ITEMS },
          { title: 'Question Practice', pct: sub.practicePct, items: PRACTICE_ITEMS },
          { title: 'Revision', pct: sub.revisionPct, items: REVISION_ITEMS },
        ].map((group) => (
          <div
            key={group.title}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {group.title}
              </h3>
              <span className="text-xs font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {group.pct}%
              </span>
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const checked = chapter.checklist[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-center gap-3 py-2 px-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateChapterChecklist(chapter.id, item.key, e.target.checked)
                      }
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span
                      className={
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }
                    >
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Topics Management + Spaced Revision Trigger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Chapter Topics ({chapter.topics.filter((t) => t.completed).length}/
                {chapter.topics.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add, rename, check off, or remove syllabus topics
              </p>
            </div>
          </div>

          <form onSubmit={handleAddTopic} className="flex gap-2">
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Add new topic to this chapter..."
              aria-label="New topic name"
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2744] dark:bg-emerald-600 text-white text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Topic
            </button>
          </form>

          {chapter.topics.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              No topics listed yet. Add your first topic above.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {chapter.topics.map((topic) => (
                <div key={topic.id} className="py-2.5 flex items-center justify-between gap-2">
                  {editingTopicId === topic.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingTopicName}
                        onChange={(e) => setEditingTopicName(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await renameChapterTopic(chapter.id, topic.id, editingTopicName);
                          setEditingTopicId(null);
                        }}
                        aria-label={`Save topic ${topic.name}`}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTopicId(null)}
                        aria-label="Cancel editing topic"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleChapterTopic(chapter.id, topic.id)}
                        className="flex-1 flex items-center gap-3 text-left min-w-0 py-1"
                      >
                        {topic.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                        )}
                        <span
                          className={`text-sm truncate ${
                            topic.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {topic.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTopicId(topic.id);
                            setEditingTopicName(topic.name);
                          }}
                          aria-label={`Rename topic ${topic.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteChapterTopic(chapter.id, topic.id)}
                          aria-label={`Delete topic ${topic.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Testing & Revisions Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Chapter Testing */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#1E3A5F] dark:text-emerald-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Chapter Tests
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTestForm((v) => !v)}
                className="text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline"
              >
                {showTestForm ? 'Close Form' : '+ Log Test'}
              </button>
            </div>

            {showTestForm && (
              <form onSubmit={handleLogChapterTest} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                {testError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{testError}</p>
                )}
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Test Name
                  </label>
                  <input
                    type="text"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Marks Obtained
                    </label>
                    <input
                      type="number"
                      value={marksObtained}
                      onChange={(e) => setMarksObtained(e.target.value)}
                      placeholder="e.g. 156"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Total Marks
                    </label>
                    <input
                      type="number"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Correct</label>
                    <input
                      type="number"
                      min="0"
                      value={correctAns}
                      onChange={(e) => setCorrectAns(e.target.value)}
                      placeholder="40"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Incorrect</label>
                    <input
                      type="number"
                      min="0"
                      value={incorrectAns}
                      onChange={(e) => setIncorrectAns(e.target.value)}
                      placeholder="4"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Skipped</label>
                    <input
                      type="number"
                      min="0"
                      value={unattemptedAns}
                      onChange={(e) => setUnattemptedAns(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Mins</label>
                    <input
                      type="number"
                      min="1"
                      value={timeTaken}
                      onChange={(e) => setTimeTaken(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                >
                  Save Chapter Test
                </button>
              </form>
            )}

            {chapterTests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No chapter tests logged yet. Logging a test populates the 30% Test component in Readiness Score.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {chapterTests.map((t) => {
                  const pct = calculateTestPercentage(t.marksObtained, t.maxMarks);
                  const acc = calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers);
                  return (
                    <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {t.testName}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {t.date} · {t.correctAnswers}C / {t.incorrectAnswers}W / {t.unattempted}U · {acc}% acc
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                        {t.marksObtained}/{t.maxMarks} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Revision & Resources Summary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Spaced Revision & Resources
              </h3>
              <button
                type="button"
                onClick={handleScheduleRevision}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-emerald-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Auto-Schedule
              </button>
            </div>
            {revSuccess && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{revSuccess}</p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {chapterRevisions.filter((r) => r.status === 'pending').length} pending revisions ·{' '}
              {chapterResources.length} linked notes/resources
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
