import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, FileText, Link2, Plus, Search, Trash2 } from 'lucide-react';
import { BroadSubject, ClassLevel, ResourceType, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import { FORMULA_BANK_ITEMS } from '../data/formulaBank';
import { getBroadSubject } from '../utils/calculations';
import { isSafeHttpUrl, validateResourceInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
const FORMULA_SUBJECTS: BroadSubject[] = ['Physics', 'Chemistry', 'Biology'];

export function ResourcesView() {
  const { chapters, resources, addResource, deleteResource } = useApp();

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
  const [type, setType] = useState<ResourceType>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filters & Mode
  const [libraryMode, setLibraryMode] = useState<'library' | 'formulas'>('library');
  const [formulaSubject, setFormulaSubject] = useState<BroadSubject>('Physics');
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState<string>('All');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterChapter, setFilterChapter] = useState<string>('All');

  React.useEffect(() => {
    if (formChapters.length > 0 && !formChapters.some((c) => c.id === chapterId)) {
      setChapterId(formChapters[0].id);
    }
  }, [formChapters, chapterId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(`${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
      if (!title.trim()) setTitle(file.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateResourceInput({
      chapterId,
      title,
      type,
      url,
      content,
      fileName,
    });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    const ch = formChapters.find((c) => c.id === chapterId);
    if (!ch) return;

    await addResource({
      classLevel,
      subject,
      chapterId: ch.id,
      chapterName: ch.name,
      type,
      title: title.trim(),
      content: content.trim(),
      url: url.trim(),
      fileName: fileName.trim(),
    });
    setTitle('');
    setContent('');
    setUrl('');
    setFileName('');
  };

  const filteredResources = resources.filter((r) => {
    if (filterClass !== 'All' && r.classLevel !== filterClass) return false;
    if (filterSubject !== 'All' && r.subject !== filterSubject) return false;
    if (filterChapter !== 'All' && r.chapterId !== filterChapter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.chapterName.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const resourceChapters = Array.from(
    new Map(resources.map((r) => [r.chapterId, r.chapterName])).entries()
  );

  const formulaBankMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const curated = FORMULA_BANK_ITEMS.filter((item) => {
      if (item.subject !== formulaSubject) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtopic.toLowerCase().includes(q) ||
        item.formula.toLowerCase().includes(q) ||
        item.keyNote.toLowerCase().includes(q)
      );
    });
    const userFormulas = resources.filter((r) => {
      if (r.type !== 'formula') return false;
      if (getBroadSubject(r.subject) !== formulaSubject) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.chapterName.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q)
      );
    });
    return { curated, userFormulas };
  }, [formulaSubject, search, resources]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Resource Form */}
      <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
            Add Note or Resource
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Save formulas, NCERT notes, lecture links, or PDF references linked directly to a chapter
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
              Resource Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ResourceType)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="note">Chapter Note</option>
              <option value="formula">Formula Sheet</option>
              <option value="link">Lecture Link</option>
              <option value="pdf">PDF Reference</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Kirchhoff Loop Sign Rules"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              required
            />
          </div>

          {(type === 'link' || type === 'pdf') && (
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                {type === 'link' ? 'Lecture / Resource URL' : 'PDF URL (optional if choosing local PDF)'}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          )}

          {type === 'pdf' && (
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Attach PDF File Reference
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-xs file:font-medium"
              />
              {fileName && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">{fileName}</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              {type === 'formula' ? 'Formulas & Key Values' : 'Notes / Summary'}
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write formulas, mnemonics, or NCERT highlights..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Save Resource
          </button>
        </form>
      </section>

      {/* Resource Library & Formula Bank */}
      <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl">
            <button
              type="button"
              onClick={() => setLibraryMode('library')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                libraryMode === 'library'
                  ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                  : 'text-[#788397] dark:text-slate-300'
              }`}
            >
              Resource Library ({filteredResources.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setLibraryMode('formulas');
                setType('formula');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                libraryMode === 'formulas'
                  ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                  : 'text-[#788397] dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Formula Bank
            </button>
          </div>

          {libraryMode === 'formulas' && (
            <div className="flex items-center gap-1 p-1 bg-[#F6F8FB] dark:bg-[#0B1526] rounded-xl">
              {FORMULA_SUBJECTS.map((fs) => (
                <button
                  key={fs}
                  type="button"
                  onClick={() => {
                    setFormulaSubject(fs);
                    setSubject(fs === 'Biology' ? 'Botany' : fs);
                    setType('formula');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    formulaSubject === fs
                      ? 'bg-white dark:bg-[#132033] text-[#23395B] dark:text-[#7CC09D] shadow-xs'
                      : 'text-[#788397] dark:text-slate-400'
                  }`}
                >
                  {fs}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              libraryMode === 'formulas'
                ? `Search ${formulaSubject} formulas & concepts...`
                : 'Search notes, formulas, chapters...'
            }
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>

        {libraryMode === 'formulas' ? (
          <div className="space-y-4">
            {formulaBankMatches.userFormulas.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#548B70] dark:text-[#7CC09D]">
                  Your Saved {formulaSubject} Formulas ({formulaBankMatches.userFormulas.length})
                </p>
                <div className="space-y-2.5">
                  {formulaBankMatches.userFormulas.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl bg-[#E7F3EC]/50 dark:bg-[#13261E]/60 border border-[#C9E4D5] dark:border-[#244A39] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                            {r.title}
                          </p>
                          <p className="text-[11px] text-[#788397] dark:text-slate-400">
                            Class {r.classLevel} · {r.subject} · {r.chapterName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteResource(r.id)}
                          aria-label={`Delete formula ${r.title}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {r.content && (
                        <pre className="whitespace-pre-wrap font-mono text-xs text-[#23395B] dark:text-slate-200 bg-white/80 dark:bg-[#0B1526] p-2.5 rounded-lg">
                          {r.content}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#23395B] dark:text-[#8FB3DF]">
                High-Yield NCERT {formulaSubject} Reference ({formulaBankMatches.curated.length})
              </p>
              {formulaBankMatches.curated.length === 0 ? (
                <p className="text-xs text-[#788397] dark:text-slate-400 py-6 text-center">
                  No formulas match your search in {formulaSubject}.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
                  {formulaBankMatches.curated.map((item) => (
                    <div key={item.id} className="py-3 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                          {item.title}
                        </p>
                        <span className="text-[11px] text-[#788397] dark:text-slate-400">
                          {item.subtopic}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-[#23395B] dark:text-[#A8D5BE] bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/70 dark:border-[#243958] px-3 py-2 rounded-xl overflow-x-auto">
                        {item.formula}
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400">{item.keyNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            aria-label="Filter resources by class"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          >
            <option value="All">All Classes</option>
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </select>

          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            aria-label="Filter resources by subject"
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
            value={filterChapter}
            onChange={(e) => setFilterChapter(e.target.value)}
            aria-label="Filter resources by chapter"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          >
            <option value="All">All Chapters</option>
            {resourceChapters.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {filteredResources.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No resources saved for this selection yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
            {filteredResources.map((r) => {
              const st = getSubjectTheme(r.subject);
              const hasSafeUrl = r.url && isSafeHttpUrl(r.url);
              return (
                <div key={r.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                        {r.type === 'link' ? (
                          <Link2 className="w-4 h-4 text-[#5276A7] dark:text-[#7CC09D] shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-[#5276A7] dark:text-[#7CC09D] shrink-0" />
                        )}
                        <p className="text-sm font-semibold text-[#253247] dark:text-slate-100 truncate">
                          {r.title}
                        </p>
                      </div>
                      <p className="text-xs text-[#788397] dark:text-slate-400 mt-0.5">
                        Class {r.classLevel} · <span className={st.accentText}>{r.subject}</span> · {r.chapterName} · {r.type.toUpperCase()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteResource(r.id)}
                      aria-label={`Delete resource ${r.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {r.content && (
                    <pre className="whitespace-pre-wrap font-sans text-xs text-[#253247] dark:text-slate-300 bg-[#F6F8FB] dark:bg-[#0B1526] p-3 rounded-xl">
                      {r.content}
                    </pre>
                  )}

                  {r.fileName && (
                    <p className="text-xs text-[#253247] dark:text-slate-300">PDF: {r.fileName}</p>
                  )}

                  {hasSafeUrl && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5276A7] dark:text-[#7CC09D] hover:underline"
                    >
                      Open Resource Link
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
      </section>
    </div>
  );
}
