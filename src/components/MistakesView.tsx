import React, { useMemo, useState } from 'react';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import {
  ClassLevel,
  MistakeCategory,
  MistakeStatus,
  SubjectName,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import { toLocalDateStr } from '../utils/calculations';
import { validateMistakeInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
const CATEGORIES: MistakeCategory[] = [
  'Conceptual mistake',
  'Calculation mistake',
  'Forgotten formula',
  'Forgotten NCERT fact',
  'Misread question',
  'Guesswork',
  'Silly mistake',
];
const STATUSES: MistakeStatus[] = ['Needs Revision', 'Reattempted', 'Resolved'];

export function MistakesView() {
  const { chapters, mistakes, bookmarks, addMistake, updateMistakeStatus, deleteMistake, addBookmark } =
    useApp();
  const [bookmarkFeedbackId, setBookmarkFeedbackId] = useState<string | null>(null);

  // Form state
  const [classLevel, setClassLevel] = useState<ClassLevel>('11');
  const [subject, setSubject] = useState<SubjectName>('Physics');
  const formChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.classLevel === classLevel && c.subject === subject)
        .sort((a, b) => a.order - b.order),
    [chapters, classLevel, subject]
  );
  const [chapterId, setChapterId] = useState<string>(formChapters[0]?.id || '');
  const [topicOrQuestion, setTopicOrQuestion] = useState('');
  const [category, setCategory] = useState<MistakeCategory>('Conceptual mistake');
  const [explanation, setExplanation] = useState('');
  const [correctConcept, setCorrectConcept] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterChapterId, setFilterChapterId] = useState<string>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');

  React.useEffect(() => {
    if (formChapters.length > 0 && !formChapters.some((c) => c.id === chapterId)) {
      setChapterId(formChapters[0].id);
    }
  }, [formChapters, chapterId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateMistakeInput({ chapterId, topicOrQuestion });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    const ch = formChapters.find((c) => c.id === chapterId);
    if (!ch) return;

    await addMistake({
      classLevel,
      subject,
      chapterId: ch.id,
      chapterName: ch.name,
      topicOrQuestion: topicOrQuestion.trim(),
      category,
      explanation: explanation.trim(),
      correctConcept: correctConcept.trim(),
      dateRecorded: toLocalDateStr(),
      status: 'Needs Revision',
    });
    setTopicOrQuestion('');
    setExplanation('');
    setCorrectConcept('');
  };

  const filteredMistakes = mistakes.filter((m) => {
    if (filterSubject !== 'All' && m.subject !== filterSubject) return false;
    if (filterChapterId !== 'All' && m.chapterId !== filterChapterId) return false;
    if (filterCategory !== 'All' && m.category !== filterCategory) return false;
    return true;
  });

  const chaptersInMistakes = Array.from(
    new Map(mistakes.map((m) => [m.chapterId, m.chapterName])).entries()
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Mistake Form */}
      <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
            Log a Mistake
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Capture test and DPP errors with the exact fix so they never recur
          </p>
        </div>

        {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

        <form onSubmit={handleSubmit} className="space-y-3">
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
              {formChapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Mistake Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MistakeCategory)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Question or Topic
            </label>
            <input
              type="text"
              value={topicOrQuestion}
              onChange={(e) => setTopicOrQuestion(e.target.value)}
              placeholder="e.g. Optimum pull force angle on rough horizontal floor"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              What Went Wrong (Explanation)
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Why did the mistake happen?"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Correct Concept / Answer
            </label>
            <textarea
              rows={2}
              value={correctConcept}
              onChange={(e) => setCorrectConcept(e.target.value)}
              placeholder="Write the exact NCERT line, formula, or solution..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Save to Mistake Notebook
          </button>
        </form>
      </section>

      {/* Mistake List & Filters */}
      <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Mistake Notebook ({filteredMistakes.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {mistakes.filter((m) => m.status === 'Needs Revision').length} need revision
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            aria-label="Filter mistakes by subject"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          >
            <option value="All">All Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filterChapterId}
            onChange={(e) => setFilterChapterId(e.target.value)}
            aria-label="Filter mistakes by chapter"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          >
            <option value="All">All Chapters</option>
            {chaptersInMistakes.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter mistakes by category"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {filteredMistakes.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No mistakes match your filter.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
            {filteredMistakes.map((m) => {
              const st = getSubjectTheme(m.subject);
              return (
                <div key={m.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#253247] dark:text-slate-100 flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                        <span>{m.topicOrQuestion}</span>
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400">
                        Class {m.classLevel} · <span className={st.accentText}>{m.subject}</span> · {m.chapterName} · {m.category} · {m.dateRecorded}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(() => {
                        const alreadyBookmarked = bookmarks.some(
                          (b) =>
                            b.chapterId === m.chapterId &&
                            b.questionText.toLowerCase() === m.topicOrQuestion.trim().toLowerCase()
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (alreadyBookmarked) return;
                              const saved = addBookmark({
                                classLevel: m.classLevel,
                                subject: m.subject,
                                chapterId: m.chapterId,
                                chapterName: m.chapterName,
                                questionText: m.topicOrQuestion,
                                answerOrSolution: m.correctConcept || m.explanation,
                                source: 'Mistake',
                                note: `${m.category} (${m.dateRecorded})`,
                              });
                              if (saved) {
                                setBookmarkFeedbackId(m.id);
                                window.setTimeout(() => setBookmarkFeedbackId(null), 1800);
                              }
                            }}
                            disabled={alreadyBookmarked}
                            aria-label={`Bookmark mistake ${m.topicOrQuestion}`}
                            title={alreadyBookmarked ? 'Already bookmarked' : 'Bookmark question'}
                            className={`p-1.5 rounded-lg transition-colors disabled:cursor-default ${
                              alreadyBookmarked || bookmarkFeedbackId === m.id
                                ? 'text-[#548B70] dark:text-[#7CC09D]'
                                : 'text-slate-400 hover:text-[#23395B] dark:hover:text-[#7CC09D]'
                            }`}
                          >
                            <Bookmark className="w-4 h-4" />
                          </button>
                        );
                      })()}
                      <select
                        value={m.status}
                        onChange={(e) => updateMistakeStatus(m.id, e.target.value as MistakeStatus)}
                        aria-label={`Status for ${m.topicOrQuestion}`}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-medium"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteMistake(m.id)}
                        aria-label={`Delete mistake ${m.topicOrQuestion}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {m.explanation && (
                    <p className="text-xs text-[#788397] dark:text-slate-400">
                      <span className="font-semibold text-[#253247] dark:text-slate-300">Error: </span>
                      {m.explanation}
                    </p>
                  )}
                  {m.correctConcept && (
                    <p className="text-xs text-[#2E5C47] dark:text-[#7CC09D] bg-[#E7F3EC] dark:bg-[#13261E] px-3 py-2 rounded-xl">
                      <span className="font-semibold">Fix: </span>
                      {m.correctConcept}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
