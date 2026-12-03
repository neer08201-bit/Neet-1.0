import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  ExternalLink,
  FileText,
  FlaskConical,
  Link2,
  Microscope,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { BroadSubject, ClassLevel, ResourceType, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import { FORMULA_BANK_ITEMS } from '../data/formulaBank';
import { ORGANIC_CHEMISTRY_REACTIONS } from '../data/chemistryReactions';
import {
  BIOLOGY_DIAGRAMS,
  BiologyDiagramCategory,
} from '../data/biologyDiagrams';
import {
  PHYSICS_CALCULATOR_FORMULAS,
  PhysicsFormulaCalculation,
  solvePhysicsFormula,
} from '../utils/physicsSolver';
import { getBroadSubject } from '../utils/calculations';
import { isSafeHttpUrl, validateResourceInput } from '../utils/validation';
import { getSubjectTheme } from '../utils/subjectTheme';
import { BiologyDiagramSvg } from './BiologyDiagramSvg';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
const FORMULA_SUBJECTS: BroadSubject[] = ['Physics', 'Chemistry', 'Biology'];
const DIAGRAM_CATEGORIES: Array<'All' | BiologyDiagramCategory> = [
  'All',
  'Cell Biology',
  'Human Physiology',
  'Plant Anatomy',
  'Reproduction',
  'Genetics',
];

type ResourcesTab = 'library' | 'formulas' | 'calculator' | 'reactions' | 'diagrams';

export function ResourcesView() {
  const { chapters, resources, addResource, deleteResource } = useApp();

  // Add resource form state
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

  // Filters & active tab
  const [libraryMode, setLibraryMode] = useState<ResourcesTab>('library');
  const [formulaSubject, setFormulaSubject] = useState<BroadSubject>('Physics');
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState<string>('All');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterChapter, setFilterChapter] = useState<string>('All');

  // Physics Formula Calculator state
  const [calcCategory, setCalcCategory] = useState<string>('All');
  const [selectedFormulaId, setSelectedFormulaId] = useState<string>(
    PHYSICS_CALCULATOR_FORMULAS[0].id
  );
  const [targetVarKey, setTargetVarKey] = useState<string>(
    PHYSICS_CALCULATOR_FORMULAS[0].variables[0].key
  );
  const [calcInputs, setCalcInputs] = useState<Record<string, string>>({});
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calcResult, setCalcResult] = useState<PhysicsFormulaCalculation | null>(null);

  // Organic Chemistry Reactions Explorer state
  const [rxnChapter, setRxnChapter] = useState<string>('All');
  const [rxnNamedOnly, setRxnNamedOnly] = useState(false);
  const [rxnSearch, setRxnSearch] = useState('');

  // Biology Diagram Library state
  const [diagramCategory, setDiagramCategory] = useState<'All' | BiologyDiagramCategory>('All');
  const [selectedDiagramId, setSelectedDiagramId] = useState<string>(BIOLOGY_DIAGRAMS[0].id);
  const [activeCalloutId, setActiveCalloutId] = useState<number | null>(1);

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

  // Physics Calculator derived items
  const calcCategories = useMemo(
    () => ['All', ...Array.from(new Set(PHYSICS_CALCULATOR_FORMULAS.map((f) => f.category)))],
    []
  );
  const filteredFormulas = useMemo(
    () =>
      PHYSICS_CALCULATOR_FORMULAS.filter(
        (f) => calcCategory === 'All' || f.category === calcCategory
      ),
    [calcCategory]
  );
  const activeFormula =
    filteredFormulas.find((f) => f.id === selectedFormulaId) || filteredFormulas[0];

  const handleSelectFormula = (id: string) => {
    setSelectedFormulaId(id);
    const nextF = PHYSICS_CALCULATOR_FORMULAS.find((f) => f.id === id);
    if (nextF) {
      setTargetVarKey(nextF.variables[0].key);
    }
    setCalcInputs({});
    setCalcError(null);
    setCalcResult(null);
  };

  const handleCalculatePhysics = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFormula) return;
    try {
      const res = solvePhysicsFormula(activeFormula.id, targetVarKey, calcInputs);
      setCalcError(null);
      setCalcResult(res);
    } catch (err) {
      setCalcResult(null);
      setCalcError(err instanceof Error ? err.message : 'Unable to solve formula.');
    }
  };

  // Organic Chemistry Reactions derived items
  const rxnChapters = useMemo(
    () => ['All', ...Array.from(new Set(ORGANIC_CHEMISTRY_REACTIONS.map((r) => r.chapterName)))],
    []
  );
  const filteredReactions = useMemo(() => {
    const q = rxnSearch.trim().toLowerCase();
    return ORGANIC_CHEMISTRY_REACTIONS.filter((r) => {
      if (rxnChapter !== 'All' && r.chapterName !== rxnChapter) return false;
      if (rxnNamedOnly && !r.isNamedReaction) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.chapterName.toLowerCase().includes(q) ||
        r.reactants.toLowerCase().includes(q) ||
        r.reagents.toLowerCase().includes(q) ||
        r.conditions.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.mechanismNote.toLowerCase().includes(q)
      );
    });
  }, [rxnChapter, rxnNamedOnly, rxnSearch]);

  // Biology Diagrams derived items
  const filteredDiagrams = useMemo(
    () =>
      BIOLOGY_DIAGRAMS.filter(
        (d) => diagramCategory === 'All' || d.category === diagramCategory
      ),
    [diagramCategory]
  );
  const activeDiagram =
    filteredDiagrams.find((d) => d.id === selectedDiagramId) || filteredDiagrams[0];

  const isWideStudyTool =
    libraryMode === 'calculator' || libraryMode === 'reactions' || libraryMode === 'diagrams';

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Bar */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl">
          {(
            [
              { id: 'library', label: `Resource Library (${resources.length})`, icon: FileText },
              { id: 'formulas', label: 'Formula Bank', icon: BookOpen },
              { id: 'calculator', label: 'Physics Calculator', icon: Calculator },
              { id: 'reactions', label: 'Organic Reactions', icon: FlaskConical },
              { id: 'diagrams', label: 'Biology Diagrams', icon: Microscope },
            ] as Array<{ id: ResourcesTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = libraryMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setLibraryMode(tab.id);
                  if (tab.id === 'formulas') setType('formula');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                    : 'text-[#788397] dark:text-slate-300 hover:text-[#23395B] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#548B70] dark:text-[#7CC09D] font-medium">
          Saved notes, formulas, reactions &amp; diagrams stay available offline
        </p>
      </section>

      {/* Physics Formula Calculator Mode */}
      {libraryMode === 'calculator' && activeFormula && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Atom className="w-4 h-4 text-[#23395B] dark:text-[#8FB3DF]" />
              <h2 className="font-display text-base font-bold text-[#253247] dark:text-slate-100">
                Select Physics Formula
              </h2>
            </div>

            <div>
              <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={calcCategory}
                onChange={(e) => {
                  const nextCat = e.target.value;
                  setCalcCategory(nextCat);
                  const first = PHYSICS_CALCULATOR_FORMULAS.find(
                    (f) => nextCat === 'All' || f.category === nextCat
                  );
                  if (first) handleSelectFormula(first.id);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-medium"
              >
                {calcCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {filteredFormulas.map((f) => {
                const selected = f.id === activeFormula.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleSelectFormula(f.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#EEF4FA] dark:bg-[#162742] border-[#23395B] dark:border-[#7CC09D]'
                        : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/80 dark:border-[#243958] hover:border-[#5276A7]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                      {f.title}
                    </p>
                    <p className="text-xs font-mono text-[#5276A7] dark:text-[#7CC09D] mt-0.5">
                      {f.equationDisplay}
                    </p>
                    <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5">
                      {f.category}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5276A7] dark:text-[#8FB3DF]">
                {activeFormula.category}
              </span>
              <h3 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100 mt-0.5">
                {activeFormula.title}
              </h3>
              <p className="font-mono text-sm text-[#23395B] dark:text-[#A8D5BE] bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200 dark:border-[#243958] px-3 py-2 rounded-xl mt-2">
                {activeFormula.equationDisplay}
              </p>
            </div>

            <form onSubmit={handleCalculatePhysics} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#788397] dark:text-slate-400 mb-1.5">
                  Solve For (Unknown Quantity)
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeFormula.variables.map((v) => {
                    const isTarget = v.key === targetVarKey;
                    return (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => {
                          setTargetVarKey(v.key);
                          setCalcResult(null);
                          setCalcError(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          isTarget
                            ? 'bg-[#23395B] dark:bg-[#548B70] text-white border-transparent'
                            : 'bg-[#F6F8FB] dark:bg-[#0B1526] text-[#253247] dark:text-slate-200 border-slate-200 dark:border-[#243958]'
                        }`}
                      >
                        {v.label} ({v.symbol})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeFormula.variables
                  .filter((v) => v.key !== targetVarKey)
                  .map((v) => (
                    <div key={v.key}>
                      <label
                        htmlFor={`phys-in-${v.key}`}
                        className="block text-xs text-[#253247] dark:text-slate-300 mb-1"
                      >
                        {v.label} ({v.symbol}) · <span className="font-mono text-[#788397]">{v.unit}</span>
                      </label>
                      <input
                        id={`phys-in-${v.key}`}
                        type="number"
                        step="any"
                        value={calcInputs[v.key] ?? ''}
                        onChange={(e) =>
                          setCalcInputs((prev) => ({ ...prev, [v.key]: e.target.value }))
                        }
                        placeholder={`Enter ${v.symbol} in ${v.unit}`}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-sm font-mono"
                      />
                    </div>
                  ))}
              </div>

              {calcError && (
                <p
                  role="alert"
                  className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3 py-2 rounded-xl"
                >
                  {calcError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-semibold"
                >
                  <Calculator className="w-4 h-4" />
                  Calculate {activeFormula.variables.find((v) => v.key === targetVarKey)?.symbol}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalcInputs({});
                    setCalcError(null);
                    setCalcResult(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#243958] text-xs font-medium text-[#788397] dark:text-slate-300"
                >
                  Clear Values
                </button>
              </div>
            </form>

            {calcResult && (
              <div
                data-testid="physics-calc-result"
                className="p-4 rounded-xl bg-[#E7F3EC]/80 dark:bg-[#13261E] border border-[#C9E4D5] dark:border-[#244A39] space-y-2.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#2E5C47] dark:text-[#7CC09D]">
                    Calculated {calcResult.targetLabel} ({calcResult.targetSymbol})
                  </p>
                  <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-white">
                    {Number(calcResult.value.toFixed(4))} {calcResult.unit}
                  </p>
                </div>
                <div className="space-y-1 pt-2 border-t border-[#C9E4D5] dark:border-[#244A39]">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#548B70] dark:text-[#7CC09D]">
                    Calculation Steps
                  </p>
                  {calcResult.steps.map((st, idx) => (
                    <p key={idx} className="font-mono text-xs text-[#253247] dark:text-slate-200">
                      {idx + 1}. {st}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Organic Chemistry Reaction Explorer Mode */}
      {libraryMode === 'reactions' && (
        <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100">
                Organic Chemistry Reaction Explorer ({filteredReactions.length})
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                NCERT-aligned NEET reactions organized by chapter with reagents, conditions, products, and mechanism notes
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#253247] dark:text-slate-200 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={rxnNamedOnly}
                onChange={(e) => setRxnNamedOnly(e.target.checked)}
                className="w-4 h-4 rounded text-[#548B70]"
              />
              Named Reactions Only
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rxnSearch}
                onChange={(e) => setRxnSearch(e.target.value)}
                placeholder="Search reaction name, reagent (e.g. NaOH, Zn-Hg), or product..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-sm"
              />
            </div>
            <div className="sm:col-span-5">
              <select
                value={rxnChapter}
                onChange={(e) => setRxnChapter(e.target.value)}
                aria-label="Filter reactions by organic chemistry chapter"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#243958] bg-[#F6F8FB] dark:bg-[#0B1526] text-sm"
              >
                {rxnChapters.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch === 'All' ? 'All Organic Chapters' : ch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredReactions.length === 0 ? (
            <p className="text-sm text-[#788397] dark:text-slate-400 py-8 text-center">
              No organic reactions match your search or filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReactions.map((rxn) => (
                <div
                  key={rxn.id}
                  className="p-4 rounded-xl bg-[#F6F8FB] dark:bg-[#0B1526] border border-slate-200/80 dark:border-[#243958] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#23395B] dark:text-slate-100">
                        {rxn.name}
                      </p>
                      <p className="text-[11px] text-[#C4823B] dark:text-[#E5B070] font-medium">
                        {rxn.chapterName}
                      </p>
                    </div>
                    {rxn.isNamedReaction && (
                      <span className="px-2 py-0.5 rounded-md bg-[#EEF4FA] dark:bg-[#192A44] text-[11px] font-semibold text-[#23395B] dark:text-[#8FB3DF] shrink-0">
                        Named
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-[#132033] border border-slate-200/70 dark:border-[#20324D] space-y-1.5 text-xs">
                    <p className="font-mono text-[#253247] dark:text-slate-100">
                      <span className="font-sans font-semibold text-[#788397] dark:text-slate-400">
                        Reactants:{' '}
                      </span>
                      {rxn.reactants}
                    </p>
                    <p className="font-mono text-[#5276A7] dark:text-[#8FB3DF]">
                      <span className="font-sans font-semibold text-[#788397] dark:text-slate-400">
                        Reagents &amp; Conditions:{' '}
                      </span>
                      {rxn.reagents} · {rxn.conditions}
                    </p>
                    <p className="font-mono font-semibold text-[#2E5C47] dark:text-[#7CC09D]">
                      <span className="font-sans text-[#788397] dark:text-slate-400">
                        Product:{' '}
                      </span>
                      {rxn.product}
                    </p>
                  </div>

                  <p className="text-xs text-[#788397] dark:text-slate-400 leading-relaxed">
                    {rxn.mechanismNote}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Biology Diagram Library Mode */}
      {libraryMode === 'diagrams' && activeDiagram && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#253247] dark:text-slate-100">
                Biology Diagram Library
              </h2>
              <p className="text-xs text-[#788397] dark:text-slate-400">
                Labelled NCERT schematics with interactive callouts and pinch/button zoom
              </p>
            </div>

            <div>
              <label className="block text-xs text-[#788397] dark:text-slate-400 mb-1">
                Syllabus Category
              </label>
              <select
                value={diagramCategory}
                onChange={(e) => {
                  const cat = e.target.value as 'All' | BiologyDiagramCategory;
                  setDiagramCategory(cat);
                  const first = BIOLOGY_DIAGRAMS.find((d) => cat === 'All' || d.category === cat);
                  if (first) {
                    setSelectedDiagramId(first.id);
                    setActiveCalloutId(first.callouts[0]?.id ?? null);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-medium"
              >
                {DIAGRAM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Biology Topics' : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {filteredDiagrams.map((d) => {
                const selected = d.id === activeDiagram.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDiagramId(d.id);
                      setActiveCalloutId(d.callouts[0]?.id ?? null);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#E7F3EC]/80 dark:bg-[#13261E] border-[#548B70] dark:border-[#7CC09D]'
                        : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/80 dark:border-[#243958]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#253247] dark:text-slate-100">
                      {d.title}
                    </p>
                    <p className="text-[11px] text-[#548B70] dark:text-[#7CC09D] mt-0.5">
                      {d.category} · {d.chapterName}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-8 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#548B70] dark:text-[#7CC09D]">
                {activeDiagram.category} · {activeDiagram.chapterName}
              </span>
              <h3 className="font-display text-lg font-bold text-[#253247] dark:text-slate-100 mt-0.5">
                {activeDiagram.title}
              </h3>
              <p className="text-xs text-[#788397] dark:text-slate-400 mt-1">
                {activeDiagram.summary}
              </p>
            </div>

            <BiologyDiagramSvg
              diagram={activeDiagram}
              activeCalloutId={activeCalloutId}
              onSelectCallout={setActiveCalloutId}
            />

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#23395B] dark:text-[#8FB3DF]">
                Labelled Structures (Tap a label or pin on diagram)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeDiagram.callouts.map((c) => {
                  const selected = activeCalloutId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveCalloutId(c.id)}
                      className={`text-left p-3 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-[#EEF4FA] dark:bg-[#162742] border-[#23395B] dark:border-[#7CC09D]'
                          : 'bg-[#F6F8FB] dark:bg-[#0B1526] border-slate-200/70 dark:border-[#243958]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#23395B] dark:text-slate-100">
                        {c.id}. {c.label}
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400 mt-1 leading-relaxed">
                        {c.explanation}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Existing 2-Column Resource Library & Formula Bank */}
      {!isWideStudyTool && (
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
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Title
                </label>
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
                    {type === 'link'
                      ? 'Lecture / Resource URL'
                      : 'PDF URL (optional if choosing local PDF)'}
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
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                      {fileName}
                    </p>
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

          {/* Resource Library & Formula Bank Panel */}
          <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
                {libraryMode === 'formulas'
                  ? `Formula Bank · ${formulaSubject}`
                  : `Saved Resources (${filteredResources.length})`}
              </h3>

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
                          <p className="text-xs text-[#788397] dark:text-slate-400">
                            {item.keyNote}
                          </p>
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
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`}
                                  aria-hidden="true"
                                />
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
                                Class {r.classLevel} ·{' '}
                                <span className={st.accentText}>{r.subject}</span> · {r.chapterName} ·{' '}
                                {r.type.toUpperCase()}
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
                            <p className="text-xs text-[#253247] dark:text-slate-300">
                              PDF: {r.fileName}
                            </p>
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
      )}
    </div>
  );
}
