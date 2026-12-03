import {
  AchievementMilestone,
  BroadSubject,
  ChapterRecord,
  DailyMcqLog,
  ExamAttempt,
  FlashcardItem,
  OfflineQueueItem,
  RevisionItem,
  StudySession,
  TestRecord,
} from '../types/neet';
import {
  calculateStudyStreak,
  calculateTestAccuracy,
  calculateTestPercentage,
  getBroadSubject,
  toLocalDateStr,
} from './calculations';

export interface FlashcardProgressStats {
  total: number;
  known: number;
  difficult: number;
  unseen: number;
  masteryPct: number;
}

export function computeFlashcardStats(cards: FlashcardItem[]): FlashcardProgressStats {
  const total = cards.length;
  if (total === 0) {
    return { total: 0, known: 0, difficult: 0, unseen: 0, masteryPct: 0 };
  }
  const known = cards.filter((c) => c.status === 'known').length;
  const difficult = cards.filter((c) => c.status === 'difficult').length;
  const unseen = total - known - difficult;
  return {
    total,
    known,
    difficult,
    unseen,
    masteryPct: Math.round((known / total) * 100),
  };
}

export function filterFlashcardsForStudy(params: {
  cards: FlashcardItem[];
  subject: string;
  chapterId: string;
  revisionDifficultOnly: boolean;
}): FlashcardItem[] {
  const { cards, subject, chapterId, revisionDifficultOnly } = params;
  return cards.filter((c) => {
    if (subject !== 'All' && c.subject !== subject) return false;
    if (chapterId !== 'All' && c.chapterId !== chapterId) return false;
    if (revisionDifficultOnly && c.status !== 'difficult') return false;
    return true;
  });
}

export interface AccuracyTimelinePoint {
  label: string;
  value: number;
  date: string;
  source: 'Test' | 'Daily MCQ';
}

export function calculateAccuracyTimeline(
  tests: TestRecord[],
  mcqLogs: DailyMcqLog[]
): AccuracyTimelinePoint[] {
  const points: AccuracyTimelinePoint[] = [];

  const byDateMcq = new Map<string, { attempted: number; correct: number }>();
  for (const log of mcqLogs) {
    const prev = byDateMcq.get(log.date) || { attempted: 0, correct: 0 };
    byDateMcq.set(log.date, {
      attempted: prev.attempted + log.attempted,
      correct: prev.correct + log.correct,
    });
  }

  for (const [date, agg] of byDateMcq.entries()) {
    if (agg.attempted > 0) {
      points.push({
        label: date.slice(5),
        value: Math.round((agg.correct / agg.attempted) * 100),
        date,
        source: 'Daily MCQ',
      });
    }
  }

  for (const t of tests) {
    if (t.correctAnswers + t.incorrectAnswers > 0) {
      points.push({
        label: t.date.slice(5),
        value: calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers),
        date: t.date,
        source: 'Test',
      });
    }
  }

  return points.sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
}

export interface SubjectTestComparisonRow {
  subject: BroadSubject;
  avgScorePct: number;
  mockAvgMarks: number | null;
  mockMaxMarks: number;
  chapterTestCount: number;
  mockCount: number;
  accuracyPct: number | null;
}

export function calculateSubjectTestComparison(
  tests: TestRecord[],
  examAttempts: ExamAttempt[] = []
): SubjectTestComparisonRow[] {
  const mockTests = tests.filter((t) => t.testCategory === 'mock');

  return (['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((subj) => {
    const maxForSubj = subj === 'Biology' ? 360 : 180;
    const chTests = tests.filter(
      (t) =>
        t.testCategory === 'chapter' &&
        !(t.notes || '').startsWith('Exam Simulator (') &&
        (subj === 'Biology'
          ? t.subject === 'Botany' || t.subject === 'Zoology'
          : t.subject === subj)
    );

    const mockMarksSum = mockTests.reduce((acc, t) => {
      if (subj === 'Physics') return acc + t.physicsMarks;
      if (subj === 'Chemistry') return acc + t.chemistryMarks;
      return acc + t.biologyMarks;
    }, 0);

    const mockAvgMarks =
      mockTests.length > 0 ? Math.round(mockMarksSum / mockTests.length) : null;
    const mockAvgPct =
      mockAvgMarks !== null ? Math.max(0, Math.min(100, Math.round((mockAvgMarks / maxForSubj) * 100))) : null;

    const chScorePct =
      chTests.length > 0
        ? Math.round(
            chTests.reduce((acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks), 0) /
              chTests.length
          )
        : null;

    const avgScorePct =
      mockAvgPct !== null && chScorePct !== null
        ? Math.round((mockAvgPct + chScorePct) / 2)
        : mockAvgPct ?? chScorePct ?? 0;

    const subjectAttempts = examAttempts
      .map((attempt) => attempt.subjectBreakdown[subj])
      .filter((stats) => stats.correct + stats.incorrect > 0);
    const accuracySources = chTests.length > 0
      ? chTests.map((t) => calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers))
      : subjectAttempts.map((stats) => calculateTestAccuracy(stats.correct, stats.incorrect));
    const accuracyPct = accuracySources.length > 0
      ? Math.round(accuracySources.reduce((sum, value) => sum + value, 0) / accuracySources.length)
      : null;

    return {
      subject: subj,
      avgScorePct,
      mockAvgMarks,
      mockMaxMarks: maxForSubj,
      chapterTestCount: chTests.length,
      mockCount: mockTests.length,
      accuracyPct,
    };
  });
}

export interface QuestionTimeAnalysis {
  totalTimedQuestions: number;
  avgSecondsPerQuestion: number;
  benchmarkSeconds: number;
  paceVerdict: 'On NEET Pace' | 'Slightly Slow' | 'Needs Speed Drill' | 'No Timed Data';
  recentRecords: Array<{
    name: string;
    date: string;
    secPerQ: number;
    questionsCount: number;
  }>;
}

export function calculateQuestionTimeAnalysis(
  tests: TestRecord[],
  examAttempts: ExamAttempt[]
): QuestionTimeAnalysis {
  const benchmarkSeconds = 60; // 180 min / 180 Qs = 60s/question in NEET-UG
  const items: Array<{ name: string; date: string; secPerQ: number; questionsCount: number }> = [];

  for (const t of tests) {
    const qCount = t.correctAnswers + t.incorrectAnswers + t.unattempted;
    if (qCount > 0 && t.timeTakenMinutes > 0) {
      items.push({
        name: t.testName,
        date: t.date,
        secPerQ: Math.round((t.timeTakenMinutes * 60) / qCount),
        questionsCount: qCount,
      });
    }
  }

  for (const a of examAttempts) {
    const savedAsTest = tests.some(
      (t) =>
        t.date === a.date &&
        t.testName === a.title &&
        (t.notes || '').startsWith('Exam Simulator (')
    );
    if (savedAsTest) continue;
    if (a.totalQuestions > 0 && a.timeTakenSeconds > 0) {
      items.push({
        name: `${a.title} (Sim)`,
        date: a.date,
        secPerQ: Math.round(a.timeTakenSeconds / a.totalQuestions),
        questionsCount: a.totalQuestions,
      });
    }
  }

  if (items.length === 0) {
    return {
      totalTimedQuestions: 0,
      avgSecondsPerQuestion: 0,
      benchmarkSeconds,
      paceVerdict: 'No Timed Data',
      recentRecords: [],
    };
  }

  const totalQ = items.reduce((acc, i) => acc + i.questionsCount, 0);
  const weightedSecs = items.reduce((acc, i) => acc + i.secPerQ * i.questionsCount, 0);
  const avgSecondsPerQuestion = Math.round(weightedSecs / Math.max(1, totalQ));

  let paceVerdict: QuestionTimeAnalysis['paceVerdict'] = 'On NEET Pace';
  if (avgSecondsPerQuestion > 85) paceVerdict = 'Needs Speed Drill';
  else if (avgSecondsPerQuestion > 65) paceVerdict = 'Slightly Slow';

  return {
    totalTimedQuestions: totalQ,
    avgSecondsPerQuestion,
    benchmarkSeconds,
    paceVerdict,
    recentRecords: items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
  };
}

export interface RevisionEffectivenessSummary {
  completedRevisions: number;
  pendingRevisions: number;
  avgRecallRating: number; // 0 if none rated
  highRecallSharePct: number; // % rated >= 4
  revisedChapterAvgScorePct: number | null;
  unrevisedChapterAvgScorePct: number | null;
}

export function calculateRevisionEffectiveness(
  revisions: RevisionItem[],
  chapters: ChapterRecord[],
  tests: TestRecord[]
): RevisionEffectivenessSummary {
  const completed = revisions.filter((r) => r.status === 'completed');
  const pending = revisions.filter((r) => r.status === 'pending');
  const rated = completed.filter((r) => r.recallRating > 0);
  const avgRecallRating =
    rated.length > 0
      ? Number((rated.reduce((acc, r) => acc + r.recallRating, 0) / rated.length).toFixed(1))
      : 0;
  const highRecallSharePct =
    rated.length > 0
      ? Math.round((rated.filter((r) => r.recallRating >= 4).length / rated.length) * 100)
      : 0;

  const revisedChapterIds = new Set<string>([
    ...completed.map((r) => r.chapterId),
    ...chapters
      .filter((c) => c.checklist.revision1 || c.checklist.revision2 || c.checklist.revision3 || c.checklist.finalRevision)
      .map((c) => c.id),
  ]);

  const chapterTests = tests.filter((t) => t.testCategory === 'chapter' && t.chapterId);
  const revScores = chapterTests
    .filter((t) => revisedChapterIds.has(t.chapterId))
    .map((t) => calculateTestPercentage(t.marksObtained, t.maxMarks));
  const unrevScores = chapterTests
    .filter((t) => !revisedChapterIds.has(t.chapterId))
    .map((t) => calculateTestPercentage(t.marksObtained, t.maxMarks));

  const revisedChapterAvgScorePct =
    revScores.length > 0 ? Math.round(revScores.reduce((a, b) => a + b, 0) / revScores.length) : null;
  const unrevisedChapterAvgScorePct =
    unrevScores.length > 0
      ? Math.round(unrevScores.reduce((a, b) => a + b, 0) / unrevScores.length)
      : null;

  return {
    completedRevisions: completed.length,
    pendingRevisions: pending.length,
    avgRecallRating,
    highRecallSharePct,
    revisedChapterAvgScorePct,
    unrevisedChapterAvgScorePct,
  };
}

export function calculateAchievements(params: {
  chapters: ChapterRecord[];
  sessions: StudySession[];
  tests: TestRecord[];
  revisions: RevisionItem[];
  flashcards: FlashcardItem[];
  todayStr?: string;
}): AchievementMilestone[] {
  const {
    chapters,
    sessions,
    tests,
    revisions,
    flashcards,
    todayStr = toLocalDateStr(),
  } = params;

  const completedChapters = chapters.filter((c) => c.status === 'Completed').length;
  const streak = calculateStudyStreak(sessions, todayStr);
  const mockCount = tests.filter((t) => t.testCategory === 'mock').length;
  const completedRevs = revisions.filter((r) => r.status === 'completed').length;
  const knownCards = flashcards.filter((c) => c.status === 'known').length;

  const defs: Array<{
    id: string;
    category: AchievementMilestone['category'];
    title: string;
    description: string;
    current: number;
    target: number;
  }> = [
    {
      id: 'ach_ch_5',
      category: 'Chapters',
      title: 'Foundation Builder',
      description: 'Complete 5 NCERT syllabus chapters',
      current: completedChapters,
      target: 5,
    },
    {
      id: 'ach_ch_25',
      category: 'Chapters',
      title: 'Syllabus Momentum',
      description: 'Complete 25 NCERT syllabus chapters',
      current: completedChapters,
      target: 25,
    },
    {
      id: 'ach_ch_60',
      category: 'Chapters',
      title: 'Senior NEET Contender',
      description: 'Complete 60 NCERT syllabus chapters',
      current: completedChapters,
      target: 60,
    },
    {
      id: 'ach_str_7',
      category: 'Streak',
      title: '7-Day Consistency',
      description: 'Study 7 consecutive days',
      current: streak,
      target: 7,
    },
    {
      id: 'ach_str_21',
      category: 'Streak',
      title: '21-Day Study Discipline',
      description: 'Maintain a 21-day study streak',
      current: streak,
      target: 21,
    },
    {
      id: 'ach_mock_1',
      category: 'Mock Tests',
      title: 'First Full Mock',
      description: 'Complete 1 full 720-mark mock assessment',
      current: mockCount,
      target: 1,
    },
    {
      id: 'ach_mock_5',
      category: 'Mock Tests',
      title: 'Mock Test Regular',
      description: 'Complete 5 full mock examinations',
      current: mockCount,
      target: 5,
    },
    {
      id: 'ach_rev_10',
      category: 'Revision & Flashcards',
      title: 'Spaced Recall Practitioner',
      description: 'Complete 10 scheduled spaced revisions',
      current: completedRevs,
      target: 10,
    },
    {
      id: 'ach_fc_15',
      category: 'Revision & Flashcards',
      title: 'Active Recall Mastery',
      description: 'Mark 15 flashcards as Known',
      current: knownCards,
      target: 15,
    },
  ];

  return defs.map((d) => ({
    ...d,
    unlocked: d.current >= d.target,
    progressPct: Math.min(100, Math.round((d.current / Math.max(1, d.target)) * 100)),
  }));
}

/**
 * Pure deduplicating queue merger for offline Firestore mutations.
 * Prevents duplicate writes for the same document during offline periods.
 */
export function enqueueOfflineSyncOp(
  queue: OfflineQueueItem[],
  nextOp: OfflineQueueItem
): OfflineQueueItem[] {
  const opKey = `${nextOp.collectionName}:${nextOp.docId}`;
  const filtered = queue.filter((q) => q.opKey !== opKey);
  if (nextOp.action === 'update') {
    const prev = queue.find((q) => q.opKey === opKey);
    if (prev && prev.action === 'set' && prev.data) {
      return [
        ...filtered,
        {
          ...prev,
          data: { ...prev.data, ...(nextOp.data || {}) },
          queuedAt: nextOp.queuedAt,
        },
      ];
    }
    if (prev && prev.action === 'update') {
      return [
        ...filtered,
        {
          ...prev,
          data: { ...(prev.data || {}), ...(nextOp.data || {}) },
          queuedAt: nextOp.queuedAt,
        },
      ];
    }
  }
  return [...filtered, { ...nextOp, opKey }];
}

export function getBroadSubjectLabel(subj: string): BroadSubject {
  if (subj === 'Physics' || subj === 'Chemistry' || subj === 'Biology') return subj;
  if (subj === 'Botany' || subj === 'Zoology') return getBroadSubject(subj);
  return 'Physics';
}
