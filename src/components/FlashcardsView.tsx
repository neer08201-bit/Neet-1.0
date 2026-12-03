import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { ClassLevel, FlashcardItem, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import { computeFlashcardStats, filterFlashcardsForStudy } from '../utils/advancedAnalytics';
import { validateFlashcardInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';
import { useBackDismiss } from '../hooks/useBackDismiss';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function FlashcardsView() {
  const {
    chapters,
    flashcards,
    addFlashcard,
    updateFlashcard,
    deleteFlashcard,
    reviewFlashcard,
    addBookmark,
  } = useApp();

  // Study deck filters
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterChapterId, setFilterChapterId] = useState<string>('All');
  const [revisionDifficultOnly, setRevisionDifficultOnly] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [bookmarkFeedback, setBookmarkFeedback] = useState<string | null>(null);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  useBackDismiss(formOpen, () => setFormOpen(false));
  const [editingCard, setEditingCard] = useState<FlashcardItem | null>(null);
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
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (formChapters.length > 0 && !formChapters.some((c) => c.id === chapterId)) {
      setChapterId(formChapters[0].id);
    }
  }, [formChapters, chapterId]);

  const stats = useMemo(() => computeFlashcardStats(flashcards), [flashcards]);

  const chapterOptionsInDeck = useMemo(() => {
    const map = new Map<string, string>();
    for (const card of flashcards) {
      if (filterSubject === 'All' || card.subject === filterSubject) {
        map.set(card.chapterId, card.chapterName);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [flashcards, filterSubject]);

  const studyDeck = useMemo(
    () =>
      filterFlashcardsForStudy({
        cards: flashcards,
        subject: filterSubject,
        chapterId: filterChapterId,
        revisionDifficultOnly,
      }),
    [flashcards, filterSubject, filterChapterId, revisionDifficultOnly]
  );

  const safeIndex = studyDeck.length > 0 ? Math.min(currentIndex, studyDeck.length - 1) : 0;
  const activeCard = studyDeck[safeIndex] || null;

  const openCreateForm = () => {
    setEditingCard(null);
    setClassLevel('11');
    setSubject(filterSubject !== 'All' ? (filterSubject as SubjectName) : 'Physics');
    setQuestion('');
    setAnswer('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (card: FlashcardItem) => {
    setEditingCard(card);
    setClassLevel(card.classLevel);
    setSubject(card.subject);
    setChapterId(card.chapterId);
    setQuestion(card.question);
    setAnswer(card.answer);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateFlashcardInput({ chapterId, question, answer });
    if (err) {
      setFormError(err);
      return;
    }
    const ch = chapters.find((c) => c.id === chapterId);
    if (!ch) {
      setFormError('Selected chapter was not found.');
      return;
    }
    if (editingCard) {
      updateFlashcard(editingCard.id, {
        classLevel,
        subject,
        chapterId: ch.id,
        chapterName: ch.name,
        question,
        answer,
      });
    } else {
      addFlashcard({
        classLevel,
        subject,
        chapterId: ch.id,
        chapterName: ch.name,
        question,
        answer,
      });
      setFilterSubject('All');
      setFilterChapterId('All');
      setRevisionDifficultOnly(false);
      setCurrentIndex(0);
    }
    setRevealed(false);
    setFormOpen(false);
  };

  const handleReview = (known: boolean) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, known);
    setRevealed(false);
    setCurrentIndex((prev) => (studyDeck.length <= 1 ? 0 : (prev + 1) % studyDeck.length));
  };

  const handleBookmarkCard = (card: FlashcardItem) => {
    const added = addBookmark({
      classLevel: card.classLevel,
      subject: card.subject,
      chapterId: card.chapterId,
      chapterName: card.chapterName,
      questionText: card.question,
      answerOrSolution: card.answer,
      source: 'Self Study',
      note: 'Saved from Flashcards active recall deck',
    });
    setBookmarkFeedback(added ? 'Question bookmarked' : 'Already bookmarked');
    window.setTimeout(() => setBookmarkFeedback(null), 2200);
  };

  return (
    <div className="space-y-6">
      {/* Summary & Controls Header */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#23395B] dark:text-[#7CC09D]" />
              <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
                Active Recall Flashcards
              </h2>
            </div>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              Tap cards to reveal NCERT formulas and key facts, then mark Know or Don&apos;t Know to queue difficult cards for revision.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold shrink-0 hover:opacity-95 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Create Flashcard
          </button>
        </div>

        {/* Learning Progress Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958]">
            <p className="text-[11px] text-[#788397] dark:text-slate-400">Deck Mastery</p>
            <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100 mt-0.5">
              {stats.masteryPct}%
            </p>
            <div className="h-1.5 bg-slate-200 dark:bg-[#1B2C44] rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#548B70] dark:bg-[#7CC09D] rounded-full transition-all duration-300"
                style={{ width: `${stats.masteryPct}%` }}
              />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#E7F3EC]/70 dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39]">
            <p className="text-[11px] text-[#2E5C47] dark:text-[#7CC09D]">Known Cards</p>
            <p className="text-xl font-mono font-bold tabular-nums text-[#2E5C47] dark:text-[#7CC09D] mt-0.5">
              {stats.known}
            </p>
            <p className="text-[11px] text-[#548B70] dark:text-[#8FD3AE]">Confident recall</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-[#231B12] border border-amber-200/80 dark:border-[#49361F]">
            <p className="text-[11px] text-amber-800 dark:text-amber-300">Need Revision</p>
            <p className="text-xl font-mono font-bold tabular-nums text-amber-800 dark:text-amber-300 mt-0.5">
              {stats.difficult}
            </p>
            <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">Marked Don&apos;t Know</p>
          </div>
          <div className="p-3 rounded-xl bg-[#EEF4FA]/80 dark:bg-[#152437] border border-[#CFE0F2] dark:border-[#264160]">
            <p className="text-[11px] text-[#5276A7] dark:text-[#8FB3DF]">Unseen / Total</p>
            <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100 mt-0.5">
              {stats.unseen} / {stats.total}
            </p>
            <p className="text-[11px] text-[#788397] dark:text-slate-400">Available offline</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterSubject}
              onChange={(e) => {
                setFilterSubject(e.target.value);
                setFilterChapterId('All');
                setCurrentIndex(0);
                setRevealed(false);
              }}
              aria-label="Filter flashcards by subject"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-xs font-medium"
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
              onChange={(e) => {
                setFilterChapterId(e.target.value);
                setCurrentIndex(0);
                setRevealed(false);
              }}
              aria-label="Filter flashcards by chapter"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-xs font-medium max-w-[260px]"
            >
              <option value="All">All Chapters ({chapterOptionsInDeck.length})</option>
              {chapterOptionsInDeck.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl w-fit">
            <button
              type="button"
              onClick={() => {
                setRevisionDifficultOnly(false);
                setCurrentIndex(0);
                setRevealed(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                !revisionDifficultOnly
                  ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                  : 'text-[#788397] dark:text-slate-300'
              }`}
            >
              All Cards ({flashcards.filter((c) => (filterSubject === 'All' || c.subject === filterSubject) && (filterChapterId === 'All' || c.chapterId === filterChapterId)).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setRevisionDifficultOnly(true);
                setCurrentIndex(0);
                setRevealed(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                revisionDifficultOnly
                  ? 'bg-amber-600 text-white dark:bg-amber-600'
                  : 'text-[#788397] dark:text-slate-300'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Difficult Revision ({stats.difficult})
            </button>
          </div>
        </div>
      </section>

      {/* Active Interactive Flashcard Stage */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-7 space-y-5">
        {!activeCard ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#253247] dark:text-slate-200">
              {revisionDifficultOnly
                ? 'No difficult cards pending revision for this filter.'
                : 'No flashcards match this subject and chapter selection.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {revisionDifficultOnly && (
                <button
                  type="button"
                  onClick={() => setRevisionDifficultOnly(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium"
                >
                  Show All Cards
                </button>
              )}
              <button
                type="button"
                onClick={openCreateForm}
                className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                Add Flashcard
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Card Header Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${getSubjectTheme(activeCard.subject).dot}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[#253247] dark:text-slate-200 truncate">
                  Class {activeCard.classLevel} · {activeCard.subject} · {activeCard.chapterName}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {bookmarkFeedback && (
                  <span className="text-[#548B70] dark:text-[#7CC09D] font-medium">
                    {bookmarkFeedback}
                  </span>
                )}
                <span className="font-mono text-[#788397] dark:text-slate-400 tabular-nums">
                  Card {safeIndex + 1} / {studyDeck.length}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    activeCard.status === 'known'
                      ? 'bg-[#E7F3EC] dark:bg-[#13261E] text-[#2E5C47] dark:text-[#7CC09D]'
                      : activeCard.status === 'difficult'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-[#1B2C44] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {activeCard.status === 'known'
                    ? 'Known'
                    : activeCard.status === 'difficult'
                      ? 'Needs Revision'
                      : 'Unseen'}
                </span>
              </div>
            </div>

            {/* Tap-to-reveal Interactive Card */}
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              data-testid="flashcard-stage"
              aria-label={revealed ? 'Hide flashcard answer' : 'Tap to reveal flashcard answer'}
              className="w-full text-left min-h-[220px] p-6 sm:p-8 rounded-2xl border-2 border-dashed border-[#CFE0F2] dark:border-[#2A4163] bg-[#F6F8FB] dark:bg-[#0B1526] hover:border-[#5276A7] dark:hover:border-[#7CC09D] transition-colors flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5276A7] dark:text-[#8FB3DF]">
                  Question Prompt
                </p>
                <p className="text-base sm:text-lg font-display font-semibold text-[#23395B] dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {activeCard.question}
                </p>
              </div>

              {revealed ? (
                <div className="pt-4 border-t border-slate-200 dark:border-[#20324D] space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#548B70] dark:text-[#7CC09D]">
                    Answer / Explanation
                  </p>
                  <p className="text-sm sm:text-base text-[#253247] dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {activeCard.answer}
                  </p>
                </div>
              ) : (
                <p className="text-xs font-medium text-[#5276A7] dark:text-[#7CC09D]">
                  Tap card to reveal answer
                </p>
              )}
            </button>

            {/* Recall Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRevealed(false);
                    setCurrentIndex((prev) => (prev - 1 + studyDeck.length) % studyDeck.length);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRevealed(false);
                    setCurrentIndex((prev) => (prev + 1) % studyDeck.length);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleBookmarkCard(activeCard)}
                  title="Bookmark this question"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Bookmark
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleReview(false)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:brightness-95"
                >
                  <X className="w-4 h-4" />
                  Don&apos;t Know
                </button>
                <button
                  type="button"
                  onClick={() => handleReview(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#548B70] hover:bg-[#46785F] text-white text-xs font-semibold"
                >
                  <Check className="w-4 h-4" />
                  Know
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Chapter-wise Flashcard List Management */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Chapter Flashcard Deck ({studyDeck.length})
          </h3>
          <span className="text-xs text-[#788397] dark:text-slate-400">
            Click any card to jump directly to it
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
          {studyDeck.map((card, idx) => {
            const st = getSubjectTheme(card.subject);
            const isCurrent = activeCard?.id === card.id;
            return (
              <div
                key={card.id}
                className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCurrent ? 'bg-[#F6F8FB]/70 dark:bg-[#0E1B2E] -mx-3 px-3 rounded-xl' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setRevealed(false);
                  }}
                  className="text-left min-w-0 flex-1 space-y-1"
                >
                  <p className="text-sm font-medium text-[#253247] dark:text-slate-100 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                    <span className="truncate">{card.question}</span>
                  </p>
                  <p className="text-xs text-[#788397] dark:text-slate-400 truncate">
                    Class {card.classLevel} · <span className={st.accentText}>{card.subject}</span> · {card.chapterName} · Reviewed {card.reviewCount}x
                  </p>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                      card.status === 'known'
                        ? 'bg-[#E7F3EC] dark:bg-[#13261E] text-[#2E5C47] dark:text-[#7CC09D]'
                        : card.status === 'difficult'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-[#1B2C44] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {card.status === 'known' ? 'Known' : card.status === 'difficult' ? 'Difficult' : 'Unseen'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditForm(card)}
                    aria-label={`Edit flashcard ${card.question}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#23395B] dark:hover:text-[#7CC09D]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFlashcard(card.id)}
                    aria-label={`Delete flashcard ${card.question}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="flashcard-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveCard}
            className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="flashcard-modal-title" className="font-display text-base font-bold text-[#23395B] dark:text-white">
                {editingCard ? 'Edit Flashcard' : 'Create New Flashcard'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close flashcard dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B2C44]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">Class</label>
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
                <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">Subject</label>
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

            <div>
              <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">Chapter</label>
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
              <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
                Front Side (Question / Concept)
              </label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. State Lenz's law and its conservation basis."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
                Back Side (Answer / Solution)
              </label>
              <textarea
                rows={3}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write the exact NCERT answer, equation, or value..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
              >
                {editingCard ? 'Save Changes' : 'Save Flashcard'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
