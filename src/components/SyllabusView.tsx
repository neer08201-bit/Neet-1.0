import React, { useState } from 'react';
import { ArchiveRestore, ChevronRight, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ChapterDifficulty,
  ChapterRecord,
  ClassLevel,
  SubjectName,
} from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  calculateChapterCompletion,
  calculateSyllabusProgress,
  formatMinutesCompact,
  isChapterRevised,
} from '../utils/calculations';
import { ChapterDetailView } from './ChapterDetailView';
import { getSubjectTheme } from '../utils/subjectTheme';
import { buildInitialChaptersForUser } from '../data/neetSyllabus';
import { useBackDismiss } from '../hooks/useBackDismiss';

interface SyllabusViewProps {
  initialClass: ClassLevel;
  selectedChapterId: string | null;
  onSelectChapterId: (id: string | null) => void;
  onStartFocusForChapter: (chapter: ChapterRecord) => void;
}

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export function SyllabusView({
  initialClass,
  selectedChapterId,
  onSelectChapterId,
  onStartFocusForChapter,
}: SyllabusViewProps) {
  const { chapters, profile, revisions, tests, addCustomChapter, restoreDeletedChapter, deleteChapter } = useApp();
  const [classLevel, setClassLevel] = useState<ClassLevel>(initialClass);
  const [subject, setSubject] = useState<SubjectName>('Physics');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Not Started' | 'In Progress' | 'Completed' | 'Revised'
  >('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ChapterDifficulty>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [chapterToDelete, setChapterToDelete] = useState<ChapterRecord | null>(null);
  useBackDismiss(showAddModal || Boolean(chapterToDelete), () => {
    setShowAddModal(false);
    setChapterToDelete(null);
  });

  // Add Chapter Modal State
  const [newName, setNewName] = useState('');
  const [newEstHours, setNewEstHours] = useState('10');
  const [newDifficulty, setNewDifficulty] = useState<ChapterDifficulty>('Moderate');
  const [newTopicsText, setNewTopicsText] = useState('');

  React.useEffect(() => {
    setClassLevel(initialClass);
  }, [initialClass]);

  const activeChapter = selectedChapterId
    ? chapters.find((c) => c.id === selectedChapterId)
    : undefined;

  if (activeChapter) {
    return (
      <ChapterDetailView
        chapter={activeChapter}
        onBack={() => onSelectChapterId(null)}
        onStartFocusForChapter={onStartFocusForChapter}
      />
    );
  }

  const classStats = calculateSyllabusProgress(chapters, { classLevel });
  const subjectStats = calculateSyllabusProgress(chapters, { classLevel, subject });
  const activeSubjectTheme = getSubjectTheme(subject);

  const filteredChapters = chapters
    .filter((c) => c.classLevel === classLevel && c.subject === subject)
    .filter((c) => {
      if (statusFilter === 'All') return true;
      if (statusFilter === 'Revised') return isChapterRevised(c, revisions);
      return c.status === statusFilter;
    })
    .filter((c) => (difficultyFilter === 'All' ? true : c.difficulty === difficultyFilter))
    .filter((c) =>
      search.trim()
        ? c.name.toLowerCase().includes(search.trim().toLowerCase()) ||
          c.topics.some((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()))
        : true
    )
    .sort((a, b) => a.order - b.order);

  const deletedOfficialChapters = buildInitialChaptersForUser(profile.uid)
    .filter(
      (chapter) =>
        chapter.classLevel === classLevel &&
        chapter.subject === subject &&
        !chapters.some((existing) => existing.id === chapter.id)
    )
    .sort((a, b) => a.order - b.order);

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await addCustomChapter({
      classLevel,
      subject,
      name: newName,
      estimatedHours: Number(newEstHours) || 10,
      difficulty: newDifficulty,
      topics: newTopicsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setNewName('');
    setNewTopicsText('');
    setShowAddModal(false);
  };

  const confirmDeleteChapter = async () => {
    if (!chapterToDelete) return;
    await deleteChapter(chapterToDelete.id);
    setChapterToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Class Switcher + Overall Class Progress */}
      <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl w-fit">
          {(['11', '12'] as ClassLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setClassLevel(lvl)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                classLevel === lvl
                  ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                  : 'text-[#253247] dark:text-slate-300 hover:text-[#23395B] dark:hover:text-white'
              }`}
            >
              Class {lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-6 text-xs sm:text-sm tabular-nums">
          <div>
            <span className="text-[#788397] dark:text-slate-400">Class {classLevel} Completion: </span>
            <span className="font-mono font-bold text-[#253247] dark:text-slate-100">
              {classStats.completionPct}%
            </span>
          </div>
          <div className="hidden sm:block text-[#788397] dark:text-slate-400">
            {classStats.completedCount}/{classStats.totalCount} chapters done
          </div>
        </div>
      </div>

      {/* Subject Dashboard Tabs: Physics, Chemistry, Biology (Botany & Zoology) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {SUBJECTS.map((subj) => {
          const st = calculateSyllabusProgress(chapters, { classLevel, subject: subj });
          const theme = getSubjectTheme(subj);
          const isSelected = subject === subj;
          const bioLabel = subj === 'Botany' || subj === 'Zoology' ? `Biology · ${subj}` : subj;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setSubject(subj)}
              className={`text-left p-4 rounded-2xl border transition-colors ${
                isSelected
                  ? `${theme.selectedBg} text-white ${theme.selectedBorder} shadow-sm`
                  : `${theme.cardBg} ${theme.border} text-[#253247] dark:text-slate-100 hover:brightness-98`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-xs ${
                    isSelected ? 'text-white/80' : theme.accentText
                  }`}
                >
                  Class {classLevel}
                </p>
                <span
                  className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white/90' : theme.dot}`}
                  aria-hidden="true"
                />
              </div>
              <p className="font-display font-semibold text-base mt-0.5">{bioLabel}</p>
              <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
                <span>
                  {st.completedCount}/{st.totalCount} ch
                </span>
                <span className="font-mono font-semibold">{st.completionPct}%</span>
              </div>
              <div
                className={`h-1.5 rounded-full overflow-hidden mt-1.5 ${
                  isSelected ? 'bg-white/25' : 'bg-white/70 dark:bg-black/25'
                }`}
              >
                <div
                  className={`h-full rounded-full ${isSelected ? 'bg-white' : theme.progressBar}`}
                  style={{ width: `${st.completionPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Subject Header, Filters & Add Chapter */}
      <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${activeSubjectTheme.dot}`}
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
                Class {classLevel} {subject} Chapters
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                Official NEET-UG rationalized syllabus · {subjectStats.totalCount} chapters ·{' '}
                {formatMinutesCompact(subjectStats.totalMinutes)} studied
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Chapter
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#788397] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chapter or topic..."
              aria-label="Search chapters or topics"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-sm"
            />
          </div>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'All' | ChapterDifficulty)}
            aria-label="Filter chapters by difficulty"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-xs font-medium text-[#253247] dark:text-slate-200"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Moderate</option>
            <option value="Hard">Hard</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl overflow-x-auto">
            {(['All', 'Not Started', 'In Progress', 'Completed', 'Revised'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#132033] text-[#23395B] dark:text-white shadow-xs'
                    : 'text-[#788397] dark:text-slate-400 hover:text-[#253247] dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {deletedOfficialChapters.length > 0 && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ArchiveRestore className="w-4 h-4 mt-0.5 text-amber-700 dark:text-amber-300 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Restore deleted official chapters
                </h3>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                  Restore a chapter to its original syllabus position. Your other chapters and saved progress will not be changed.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {deletedOfficialChapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white/70 dark:bg-[#132033]/70 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-mono text-amber-700 dark:text-amber-300 tabular-nums">
                      {String(chapter.order).padStart(2, '0')}.
                    </span>
                    <span className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                      {chapter.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void restoreDeletedChapter(chapter.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    Restore chapter
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chapters List */}
        {filteredChapters.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#788397] dark:text-slate-400">
            No chapters match your current filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
            {filteredChapters.map((ch) => {
              const pct = calculateChapterCompletion(ch);
              const revised = isChapterRevised(ch, revisions);
              const chTests = tests.filter(
                (t) => t.testCategory === 'chapter' && t.chapterId === ch.id
              );
              const latestTest = chTests[0];
              return (
                <div
                  key={ch.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F8FB] dark:hover:bg-[#1B2C44]/40 px-2 rounded-xl transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectChapterId(ch.id)}
                    className="flex-1 text-left min-w-0 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#788397] tabular-nums">
                        {String(ch.order).padStart(2, '0')}.
                      </span>
                      <span className="font-medium text-sm sm:text-base text-[#253247] dark:text-slate-100 truncate">
                        {ch.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                      {ch.status}
                      {revised ? ' · Revised' : ''} · {ch.difficulty} · {formatMinutesCompact(ch.studyMinutes)} /{' '}
                      {ch.estimatedHours}h est. · {ch.topics.filter((t) => t.completed).length}/
                      {ch.topics.length} topics
                      {latestTest ? ` · Latest test ${latestTest.marksObtained}/${latestTest.maxMarks}` : ''}
                    </p>
                  </button>

                  <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                    <div className="w-28 space-y-1">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-[#788397] dark:text-slate-400">Progress</span>
                        <span className="font-semibold text-[#253247] dark:text-slate-100">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${activeSubjectTheme.progressBar} rounded-full`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setChapterToDelete(ch)}
                      aria-label={`Remove ${ch.name}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectChapterId(ch.id)}
                      aria-label={`Open ${ch.name}`}
                      className="p-2 rounded-lg text-[#788397] hover:text-[#23395B] dark:hover:text-[#7CC09D] hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Custom Chapter Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
                Add Chapter to Class {classLevel} {subject}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#788397] hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddChapter} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#788397] dark:text-slate-400 mb-1">
                  Chapter Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Experimental Physics Practice"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#788397] dark:text-slate-400 mb-1">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={newEstHours}
                    onChange={(e) => setNewEstHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#788397] dark:text-slate-400 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value as ChapterDifficulty)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#788397] dark:text-slate-400 mb-1">
                  Topics (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={newTopicsText}
                  onChange={(e) => setNewTopicsText(e.target.value)}
                  placeholder="Topic 1, Topic 2, Topic 3"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#788397] dark:text-slate-300 hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium"
                >
                  Create Chapter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Chapter Confirmation Modal */}
      {chapterToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-chapter-title"
        >
          <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl max-w-sm w-full p-5 space-y-4">
            <h3
              id="delete-chapter-title"
              className="font-display text-base font-bold text-[#253247] dark:text-slate-100"
            >
              Remove chapter?
            </h3>
            <p className="text-xs text-[#788397] dark:text-slate-400">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-[#253247] dark:text-slate-200">
                {chapterToDelete.name}
              </span>{' '}
              from Class {chapterToDelete.classLevel} {chapterToDelete.subject}? Its checklist progress and topics will be removed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChapterToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#253247] dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteChapter}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Remove Chapter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
