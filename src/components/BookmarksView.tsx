import React, { useMemo, useState } from 'react';
import { Bookmark, Plus, Search, Trash2 } from 'lucide-react';
import { BookmarkSource, ClassLevel, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import { validateBookmarkInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function BookmarksView() {
  const { chapters, bookmarks, addBookmark, removeBookmark } = useApp();

  // Add bookmark form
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
  const [questionText, setQuestionText] = useState('');
  const [answerOrSolution, setAnswerOrSolution] = useState('');
  const [note, setNote] = useState('');
  const [source, setSource] = useState<BookmarkSource>('Self Study');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Filters
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterChapterId, setFilterChapterId] = useState<string>('All');
  const [search, setSearch] = useState('');

  React.useEffect(() => {
    if (formChapters.length > 0 && !formChapters.some((c) => c.id === chapterId)) {
      setChapterId(formChapters[0].id);
    }
  }, [formChapters, chapterId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateBookmarkInput({ chapterId, questionText });
    if (err) {
      setFormError(err);
      return;
    }
    const ch = formChapters.find((c) => c.id === chapterId);
    if (!ch) return;

    const added = addBookmark({
      classLevel,
      subject,
      chapterId: ch.id,
      chapterName: ch.name,
      questionText,
      answerOrSolution,
      source,
      note,
    });
    if (!added) {
      setFormError('This question is already bookmarked under the selected chapter.');
      return;
    }
    setFormError(null);
    setQuestionText('');
    setAnswerOrSolution('');
    setNote('');
    setSavedFeedback('Question added to bookmarks.');
    window.setTimeout(() => setSavedFeedback(null), 2500);
  };

  const chapterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of bookmarks) {
      if (filterSubject === 'All' || b.subject === filterSubject) {
        map.set(b.chapterId, b.chapterName);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [bookmarks, filterSubject]);

  const filteredBookmarks = bookmarks.filter((b) => {
    if (filterSubject !== 'All' && b.subject !== filterSubject) return false;
    if (filterChapterId !== 'All' && b.chapterId !== filterChapterId) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        b.questionText.toLowerCase().includes(q) ||
        b.chapterName.toLowerCase().includes(q) ||
        b.answerOrSolution.toLowerCase().includes(q) ||
        b.note.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Custom Bookmark Form */}
      <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
            Bookmark Important Question
          </h2>
          <p className="text-xs text-[#788397] dark:text-slate-400">
            Save high-yield or tricky questions here, or bookmark directly from Mistake Notebook and Exam Simulator.
          </p>
        </div>

        {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}
        {savedFeedback && (
          <p className="text-xs font-medium text-[#548B70] dark:text-[#7CC09D]">{savedFeedback}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Class</label>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Chapter</label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
              >
                {formChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookmarkSource)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
              >
                <option value="Self Study">Self Study</option>
                <option value="Exam Practice">Exam Practice</option>
                <option value="Mistake">Mistake Review</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Question</label>
            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Write or paste the difficult NEET question..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Answer / Key Solution
            </label>
            <textarea
              rows={2}
              value={answerOrSolution}
              onChange={(e) => setAnswerOrSolution(e.target.value)}
              placeholder="Correct option, derivation, or NCERT page reference..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Revision Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Watch sign convention in lens equation"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Save Bookmark
          </button>
        </form>
      </section>

      {/* Bookmarked Questions List */}
      <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#23395B] dark:text-[#7CC09D]" />
            <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
              Bookmarked Questions ({filteredBookmarks.length})
            </h3>
          </div>
          <span className="text-xs text-[#788397] dark:text-slate-400">
            Organised by subject & chapter
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bookmarks..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1526] text-xs"
            />
          </div>

          <select
            value={filterSubject}
            onChange={(e) => {
              setFilterSubject(e.target.value);
              setFilterChapterId('All');
            }}
            aria-label="Filter bookmarks by subject"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1526] text-xs"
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
            aria-label="Filter bookmarks by chapter"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-slate-50 dark:bg-[#0B1526] text-xs"
          >
            <option value="All">All Chapters</option>
            {chapterOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {filteredBookmarks.length === 0 ? (
          <p className="text-sm text-[#788397] dark:text-slate-400 py-10 text-center">
            No bookmarked questions yet. Save tricky questions from the form, Mistake Notebook, or Exam Simulator.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
            {filteredBookmarks.map((b) => {
              const st = getSubjectTheme(b.subject);
              return (
                <div key={b.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#253247] dark:text-slate-100 flex items-start gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${st.dot}`} aria-hidden="true" />
                        <span>{b.questionText}</span>
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400">
                        Class {b.classLevel} · <span className={st.accentText}>{b.subject}</span> · {b.chapterName} · {b.source}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeBookmark(b.id)}
                      aria-label={`Remove bookmark ${b.questionText}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#243958] text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>

                  {b.answerOrSolution && (
                    <p className="text-xs text-[#2E5C47] dark:text-[#7CC09D] bg-[#E7F3EC] dark:bg-[#13261E] px-3 py-2 rounded-xl whitespace-pre-wrap">
                      <span className="font-semibold">Solution: </span>
                      {b.answerOrSolution}
                    </p>
                  )}

                  {b.note && (
                    <p className="text-xs text-[#788397] dark:text-slate-400">
                      <span className="font-semibold text-[#253247] dark:text-slate-300">Note: </span>
                      {b.note}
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
