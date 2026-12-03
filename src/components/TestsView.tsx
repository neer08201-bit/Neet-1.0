import React, { useMemo, useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import { ClassLevel, SubjectName } from '../types/neet';
import { useApp } from '../context/AppContext';
import {
  calculateTestAccuracy,
  calculateTestPercentage,
  toLocalDateStr,
} from '../utils/calculations';
import { validateTestInput } from '../utils/validation';
import { SimpleLineChart } from './Charts';
import { getSubjectTheme } from '../utils/subjectTheme';

const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

interface TestsViewProps {
  onOpenExamSimulator?: () => void;
}

export function TestsView({ onOpenExamSimulator }: TestsViewProps) {
  const { chapters, tests, addTestRecord, deleteTestRecord } = useApp();
  const [section, setSection] = useState<'mock' | 'chapter'>('mock');

  // Shared form fields
  const [testDate, setTestDate] = useState(toLocalDateStr());
  const [testName, setTestName] = useState('');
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

  const [physicsMarks, setPhysicsMarks] = useState('140');
  const [chemistryMarks, setChemistryMarks] = useState('150');
  const [biologyMarks, setBiologyMarks] = useState('315');
  const [maxMarks, setMaxMarks] = useState('180');
  const [marksObtained, setMarksObtained] = useState('150');
  const [correct, setCorrect] = useState('155');
  const [incorrect, setIncorrect] = useState('18');
  const [unattempted, setUnattempted] = useState('7');
  const [timeTaken, setTimeTaken] = useState('180');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (availableChapters.length > 0 && !availableChapters.some((c) => c.id === chapterId)) {
      setChapterId(availableChapters[0].id);
    }
  }, [availableChapters, chapterId]);

  const mockTests = tests
    .filter((t) => t.testCategory === 'mock')
    .sort((a, b) => a.date.localeCompare(b.date));
  const chapterTests = tests
    .filter((t) => t.testCategory === 'chapter')
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isMock = section === 'mock';
    const phy = isMock ? Number(physicsMarks) || 0 : subject === 'Physics' ? Number(marksObtained) || 0 : 0;
    const chem = isMock ? Number(chemistryMarks) || 0 : subject === 'Chemistry' ? Number(marksObtained) || 0 : 0;
    const bio = isMock
      ? Number(biologyMarks) || 0
      : subject === 'Botany' || subject === 'Zoology'
        ? Number(marksObtained) || 0
        : 0;
    const total = isMock ? phy + chem + bio : Number(marksObtained);
    const max = isMock ? 720 : Number(maxMarks);

    const err = validateTestInput({
      testName,
      maxMarks: max,
      marksObtained: total,
      correctAnswers: Number(correct) || 0,
      incorrectAnswers: Number(incorrect) || 0,
      unattempted: Number(unattempted) || 0,
    });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);

    const ch = availableChapters.find((c) => c.id === chapterId);
    await addTestRecord({
      testCategory: section,
      testName: testName.trim(),
      date: testDate,
      classLevel: isMock ? 'All' : classLevel,
      subject: isMock ? 'Full Syllabus' : subject,
      chapterId: isMock ? '' : ch?.id || '',
      chapterName: isMock ? '' : ch?.name || '',
      physicsMarks: phy,
      chemistryMarks: chem,
      biologyMarks: bio,
      marksObtained: total,
      maxMarks: max,
      correctAnswers: Number(correct) || 0,
      incorrectAnswers: Number(incorrect) || 0,
      unattempted: Number(unattempted) || 0,
      timeTakenMinutes: Number(timeTaken) || 0,
      notes,
    });
    setTestName('');
    setNotes('');
  };

  const handleSwitchSection = (next: 'mock' | 'chapter') => {
    setSection(next);
    setFormError(null);
    if (next === 'mock') {
      setTimeTaken('180');
      setMaxMarks('720');
      setCorrect('155');
      setIncorrect('18');
      setUnattempted('7');
    } else {
      setTimeTaken('45');
      setMaxMarks('180');
      setMarksObtained('150');
      setCorrect('40');
      setIncorrect('4');
      setUnattempted('1');
    }
  };

  const activeTests = (section === 'mock' ? mockTests : chapterTests).slice().reverse();
  const chartData = (section === 'mock' ? mockTests : chapterTests).map((t) => ({
    label: t.date.slice(5),
    value: section === 'mock' ? t.marksObtained : calculateTestPercentage(t.marksObtained, t.maxMarks),
  }));

  const analyzer = useMemo(() => {
    const list = section === 'mock' ? mockTests : chapterTests;
    if (list.length === 0) return null;
    const count = list.length;
    const avgScorePct = Math.round(
      list.reduce((acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks), 0) / count
    );
    const avgAccuracy = Math.round(
      list.reduce((acc, t) => acc + calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers), 0) / count
    );
    const totalCorrect = list.reduce((acc, t) => acc + t.correctAnswers, 0);
    const totalIncorrect = list.reduce((acc, t) => acc + t.incorrectAnswers, 0);
    if (section === 'mock') {
      const avgTotal = Math.round(list.reduce((acc, t) => acc + t.marksObtained, 0) / count);
      const bestScore = Math.max(...list.map((t) => t.marksObtained));
      const avgPhy = Math.round(list.reduce((acc, t) => acc + t.physicsMarks, 0) / count);
      const avgChem = Math.round(list.reduce((acc, t) => acc + t.chemistryMarks, 0) / count);
      const avgBio = Math.round(list.reduce((acc, t) => acc + t.biologyMarks, 0) / count);
      return {
        isMock: true as const,
        avgTotal,
        bestScore,
        avgPhy,
        avgChem,
        avgBio,
        avgAccuracy,
        totalCorrect,
        totalIncorrect,
        avgScorePct,
      };
    }
    const bestPct = Math.max(...list.map((t) => calculateTestPercentage(t.marksObtained, t.maxMarks)));
    return {
      isMock: false as const,
      avgScorePct,
      bestPct,
      avgAccuracy,
      totalCorrect,
      totalIncorrect,
    };
  }, [section, mockTests, chapterTests]);

  return (
    <div className="space-y-6">
      {/* Section Switcher: Full Mock Tests vs Chapter Tests */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => handleSwitchSection('mock')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              section === 'mock'
                ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                : 'text-[#788397] dark:text-slate-300'
            }`}
          >
            Full Mock Tests ({mockTests.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchSection('chapter')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              section === 'chapter'
                ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                : 'text-[#788397] dark:text-slate-300'
            }`}
          >
            Chapter Tests ({chapterTests.length})
          </button>
        </div>

        {onOpenExamSimulator && (
          <button
            type="button"
            onClick={onOpenExamSimulator}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#23395B]/20 dark:border-[#7CC09D]/40 bg-white dark:bg-[#132033] text-xs font-semibold text-[#23395B] dark:text-[#7CC09D] hover:bg-[#EEF4FA] dark:hover:bg-[#1B2C44]"
          >
            <Play className="w-3.5 h-3.5" />
            Launch Timed Exam Simulator
          </button>
        )}
      </div>

      {/* Subject-Wise Mock & Accuracy Analyzer Strip */}
      {analyzer && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {analyzer.isMock ? (
            <>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Avg Mock Score</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100 mt-1">
                  {analyzer.avgTotal}/720
                </p>
                <p className="text-[11px] text-[#548B70] dark:text-[#7CC09D] mt-0.5 tabular-nums">
                  Best: {analyzer.bestScore}/720
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Physics Avg</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.avgPhy}/180
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
                  {Math.round((analyzer.avgPhy / 180) * 100)}% avg
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Chemistry Avg</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.avgChem}/180
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
                  {Math.round((analyzer.avgChem / 180) * 100)}% avg
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Biology Avg</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.avgBio}/360
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
                  {Math.round((analyzer.avgBio / 360) * 100)}% avg
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Overall Accuracy</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D] mt-1">
                  {analyzer.avgAccuracy}%
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5 tabular-nums">
                  {analyzer.avgScorePct}% mean score
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Correct vs Wrong</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.totalCorrect} / {analyzer.totalIncorrect}
                </p>
                <p className="text-[11px] text-[#788397] dark:text-slate-400 mt-0.5">
                  Across {mockTests.length} mock(s)
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Avg Quiz Score</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#23395B] dark:text-slate-100 mt-1">
                  {analyzer.avgScorePct}%
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Best Chapter Score</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D] mt-1">
                  {analyzer.bestPct}%
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Avg Accuracy</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.avgAccuracy}%
                </p>
              </div>
              <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-4">
                <p className="text-xs text-[#788397] dark:text-slate-400">Correct vs Wrong</p>
                <p className="text-xl font-mono font-bold tabular-nums text-[#253247] dark:text-slate-100 mt-1">
                  {analyzer.totalCorrect} / {analyzer.totalIncorrect}
                </p>
              </div>
            </>
          )}
        </section>
      )}

      {/* Performance Graph */}
      <section className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 sm:p-6 space-y-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {section === 'mock' ? 'Full Mock Test Score Progression (/720)' : 'Chapter Test Percentage Trend (%)'}
        </h2>
        <SimpleLineChart
          data={chartData}
          maxY={section === 'mock' ? 720 : 100}
          unit={section === 'mock' ? '' : '%'}
          emptyLabel={`Log your first ${section === 'mock' ? 'full mock' : 'chapter'} test below to see your trend.`}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Log Test Form */}
        <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            {section === 'mock' ? 'Record Full Mock Test' : 'Record Chapter Test'}
          </h3>
          {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Test Name
                </label>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder={section === 'mock' ? 'Mock Test 03' : 'Laws of Motion Quiz'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
            </div>

            {section === 'chapter' ? (
              <>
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
                    {availableChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Marks Obtained
                    </label>
                    <input
                      type="number"
                      value={marksObtained}
                      onChange={(e) => setMarksObtained(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Maximum Marks
                    </label>
                    <input
                      type="number"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Physics (/180)
                  </label>
                  <input
                    type="number"
                    value={physicsMarks}
                    onChange={(e) => setPhysicsMarks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Chem (/180)
                  </label>
                  <input
                    type="number"
                    value={chemistryMarks}
                    onChange={(e) => setChemistryMarks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Biology (/360)
                  </label>
                  <input
                    type="number"
                    value={biologyMarks}
                    onChange={(e) => setBiologyMarks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Correct</label>
                <input
                  type="number"
                  min="0"
                  value={correct}
                  onChange={(e) => setCorrect(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Incorrect</label>
                <input
                  type="number"
                  min="0"
                  value={incorrect}
                  onChange={(e) => setIncorrect(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Unattempted</label>
                <input
                  type="number"
                  min="0"
                  value={unattempted}
                  onChange={(e) => setUnattempted(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Time (m)</label>
                <input
                  type="number"
                  min="1"
                  value={timeTaken}
                  onChange={(e) => setTimeTaken(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Analysis Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pacing observations or weak sections..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#23395B] dark:bg-[#548B70] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Save Test Result
            </button>
          </form>
        </section>

        {/* Test History Table */}
        <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            {section === 'mock' ? 'Mock Test History' : 'Chapter Test History'}
          </h3>

          {activeTests.length === 0 ? (
            <p className="text-sm text-[#788397] dark:text-slate-400 py-8 text-center">
              No {section === 'mock' ? 'full mock' : 'chapter'} tests recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D]">
              {activeTests.map((t) => {
                const pct = calculateTestPercentage(t.marksObtained, t.maxMarks);
                const acc = calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers);
                const subjTheme = t.testCategory === 'chapter' ? getSubjectTheme(t.subject) : null;
                return (
                  <div key={t.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-[#253247] dark:text-slate-100 flex items-center gap-2">
                        {subjTheme && <span className={`w-2 h-2 rounded-full shrink-0 ${subjTheme.dot}`} aria-hidden="true" />}
                        <span className="truncate">{t.testName}</span>
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                        {t.date}
                        {t.testCategory === 'chapter' ? ` · Class ${t.classLevel} ${t.subject} · ${t.chapterName}` : ''}
                        {t.testCategory === 'mock'
                          ? ` · P: ${t.physicsMarks} · C: ${t.chemistryMarks} · B: ${t.biologyMarks}`
                          : ''}
                      </p>
                      <p className="text-xs text-[#788397] dark:text-slate-400 tabular-nums">
                        {t.correctAnswers} Correct · {t.incorrectAnswers} Wrong · {t.unattempted} Unattempted ·{' '}
                        {acc}% Accuracy · {t.timeTakenMinutes} mins
                      </p>
                      {t.notes && (
                        <p className="text-xs text-[#253247] dark:text-slate-300">{t.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-base font-mono font-bold tabular-nums text-[#548B70] dark:text-[#7CC09D]">
                          {t.marksObtained}/{t.maxMarks}
                        </p>
                        <p className="text-xs font-mono text-[#788397] tabular-nums">{pct}%</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteTestRecord(t.id)}
                        aria-label={`Delete test ${t.testName}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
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
      </div>
    </div>
  );
}
