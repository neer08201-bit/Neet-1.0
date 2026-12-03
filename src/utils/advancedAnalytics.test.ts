import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccuracyTimeline,
  calculateAchievements,
  calculateQuestionTimeAnalysis,
  calculateRevisionEffectiveness,
  calculateSubjectTestComparison,
  computeFlashcardStats,
  enqueueOfflineSyncOp,
  filterFlashcardsForStudy,
} from './advancedAnalytics';
import {
  ChapterRecord,
  DailyMcqLog,
  ExamAttempt,
  FlashcardItem,
  OfflineQueueItem,
  RevisionItem,
  StudySession,
  TestRecord,
} from '../types/neet';

const sampleCards: FlashcardItem[] = [
  {
    id: 'f1',
    classLevel: '11',
    subject: 'Physics',
    chapterId: 'phy-1',
    chapterName: 'Kinematics',
    question: 'Q1',
    answer: 'A1',
    status: 'known',
    reviewCount: 2,
    knownCount: 2,
    isStarter: true,
    lastReviewedAt: '2026-05-01',
    createdAt: '2026-05-01',
  },
  {
    id: 'f2',
    classLevel: '11',
    subject: 'Physics',
    chapterId: 'phy-1',
    chapterName: 'Kinematics',
    question: 'Q2',
    answer: 'A2',
    status: 'difficult',
    reviewCount: 1,
    knownCount: 0,
    isStarter: false,
    lastReviewedAt: '2026-05-01',
    createdAt: '2026-05-01',
  },
  {
    id: 'f3',
    classLevel: '12',
    subject: 'Chemistry',
    chapterId: 'chem-1',
    chapterName: 'Aldehydes',
    question: 'Q3',
    answer: 'A3',
    status: 'unseen',
    reviewCount: 0,
    knownCount: 0,
    isStarter: true,
    lastReviewedAt: '',
    createdAt: '2026-05-01',
  },
];

test('computeFlashcardStats and filterFlashcardsForStudy behave deterministically', () => {
  const stats = computeFlashcardStats(sampleCards);
  assert.deepEqual(stats, {
    total: 3,
    known: 1,
    difficult: 1,
    unseen: 1,
    masteryPct: 33,
  });

  const emptyStats = computeFlashcardStats([]);
  assert.equal(emptyStats.masteryPct, 0);

  const difficultPhys = filterFlashcardsForStudy({
    cards: sampleCards,
    subject: 'Physics',
    chapterId: 'All',
    revisionDifficultOnly: true,
  });
  assert.equal(difficultPhys.length, 1);
  assert.equal(difficultPhys[0].id, 'f2');
});

test('advanced analytics functions calculate accuracy timeline, subject tests, time pace, and revision impact', () => {
  const tests: TestRecord[] = [
    {
      id: 't1',
      userId: 'u1',
      testName: 'Mock 1',
      testCategory: 'mock',
      classLevel: 'All',
      subject: 'Full Syllabus',
      chapterId: '',
      chapterName: 'Full Syllabus',
      date: '2026-05-01',
      physicsMarks: 140,
      chemistryMarks: 150,
      biologyMarks: 320,
      marksObtained: 610,
      maxMarks: 720,
      correctAnswers: 155,
      incorrectAnswers: 10,
      unattempted: 15,
      timeTakenMinutes: 180,
      notes: '',
    },
    {
      id: 't2',
      userId: 'u1',
      testName: 'Kinematics Quiz',
      testCategory: 'chapter',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'phy-1',
      chapterName: 'Kinematics',
      date: '2026-05-02',
      physicsMarks: 0,
      chemistryMarks: 0,
      biologyMarks: 0,
      marksObtained: 80,
      maxMarks: 100,
      correctAnswers: 20,
      incorrectAnswers: 5,
      unattempted: 0,
      timeTakenMinutes: 25,
      notes: '',
    },
  ];

  const mcqLogs: DailyMcqLog[] = [
    {
      id: 'm1',
      date: '2026-05-03',
      subject: 'Botany',
      chapterId: 'bot-1',
      chapterName: 'Cell Biology',
      attempted: 50,
      correct: 45,
      incorrect: 5,
      notes: '',
      createdAt: '2026-05-03T10:00:00Z',
    },
  ];

  const timeline = calculateAccuracyTimeline(tests, mcqLogs);
  assert.equal(timeline.length, 3);
  assert.equal(timeline[2].source, 'Daily MCQ');
  assert.equal(timeline[2].value, 90);

  const subjComparison = calculateSubjectTestComparison(tests);
  const phys = subjComparison.find((s) => s.subject === 'Physics');
  assert.ok(phys);
  assert.equal(phys.mockAvgMarks, 140);
  assert.equal(phys.chapterTestCount, 1);
  assert.equal(phys.accuracyPct, 80);
  assert.equal(subjComparison.find((s) => s.subject === 'Chemistry')?.accuracyPct, null);
  assert.equal(subjComparison.find((s) => s.subject === 'Biology')?.accuracyPct, null);

  const examAttempts: ExamAttempt[] = [
    {
      id: 'ex1',
      title: 'Quick Drill',
      date: '2026-05-04',
      mode: 'quick15',
      totalQuestions: 12,
      correctCount: 10,
      incorrectCount: 2,
      unattemptedCount: 0,
      score: 38,
      maxMarks: 48,
      accuracyPct: 83,
      timeTakenSeconds: 600,
      avgSecondsPerQuestion: 50,
      subjectBreakdown: {
        Physics: { correct: 3, incorrect: 0, unattempted: 0, score: 12, maxMarks: 12 },
        Chemistry: { correct: 2, incorrect: 1, unattempted: 0, score: 7, maxMarks: 12 },
        Biology: { correct: 5, incorrect: 1, unattempted: 0, score: 19, maxMarks: 24 },
      },
    },
  ];

  const pace = calculateQuestionTimeAnalysis(tests, examAttempts);
  assert.equal(pace.benchmarkSeconds, 60);
  assert.equal(pace.totalTimedQuestions, 180 + 25 + 12);
  assert.equal(pace.paceVerdict, 'On NEET Pace');

  const attemptSavedToTests: TestRecord = {
    ...tests[0],
    id: 'sim-saved',
    testName: examAttempts[0].title,
    date: examAttempts[0].date,
    testCategory: 'chapter',
    notes: 'Exam Simulator (83% accuracy, 50s/Q)',
    correctAnswers: examAttempts[0].correctCount,
    incorrectAnswers: examAttempts[0].incorrectCount,
    unattempted: examAttempts[0].unattemptedCount,
    timeTakenMinutes: 10,
  };
  const paceWithSavedAttempt = calculateQuestionTimeAnalysis(
    [...tests, attemptSavedToTests],
    examAttempts
  );
  assert.equal(paceWithSavedAttempt.totalTimedQuestions, 180 + 25 + 12);
  assert.equal(
    calculateSubjectTestComparison(tests, examAttempts).find((s) => s.subject === 'Chemistry')?.accuracyPct,
    67
  );

  const revisions: RevisionItem[] = [
    {
      id: 'r1',
      userId: 'u1',
      classLevel: '11',
      chapterId: 'phy-1',
      chapterName: 'Kinematics',
      subject: 'Physics',
      topicName: '',
      intervalDay: 1,
      scheduledDate: '2026-05-01',
      completedDate: '2026-05-01',
      status: 'completed',
      recallRating: 5,
      notes: '',
    },
  ];

  const chapters: ChapterRecord[] = [
    {
      id: 'phy-1',
      userId: 'u1',
      name: 'Kinematics',
      classLevel: '11',
      subject: 'Physics',
      order: 1,
      estimatedHours: 8,
      difficulty: 'Moderate',
      status: 'Completed',
      studyMinutes: 120,
      questionsSolved: 60,
      lastStudiedDate: '2026-05-01',
      nextRevisionDate: '',
      checklist: {
        theoryCompleted: true,
        lectureWatched: true,
        notesPrepared: true,
        ncertRead: true,
        basicQuestions: true,
        moduleQuestions: true,
        ncertQuestions: true,
        dppQuestions: true,
        pyqQuestions: true,
        additionalPractice: false,
        revision1: true,
        revision2: false,
        revision3: false,
        finalRevision: false,
      },
      topics: [],
    },
  ];

  const revEff = calculateRevisionEffectiveness(revisions, chapters, tests);
  assert.equal(revEff.completedRevisions, 1);
  assert.equal(revEff.avgRecallRating, 5);
  assert.equal(revEff.revisedChapterAvgScorePct, 80);

  const sessions: StudySession[] = [
    {
      id: 's1',
      userId: 'u1',
      date: '2026-05-04',
      startTime: '2026-05-04T09:00:00Z',
      endTime: '2026-05-04T10:00:00Z',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'phy-1',
      chapterName: 'Kinematics',
      topicName: '',
      activity: 'Solve questions',
      mode: 'pomodoro',
      durationSeconds: 3600,
      notes: '',
    },
  ];

  const achievements = calculateAchievements({
    chapters,
    sessions,
    tests,
    revisions,
    flashcards: sampleCards,
    todayStr: '2026-05-04',
  });
  const firstMockAch = achievements.find((a) => a.id === 'ach_mock_1');
  assert.ok(firstMockAch?.unlocked);
});

test('enqueueOfflineSyncOp deduplicates and merges repeated edits on the same document', () => {
  let queue: OfflineQueueItem[] = [];
  queue = enqueueOfflineSyncOp(queue, {
    opKey: 'tasks:t1',
    collectionName: 'tasks',
    docId: 't1',
    action: 'set',
    data: { id: 't1', completed: false, notes: 'initial' },
    queuedAt: '2026-05-01T10:00:00Z',
  });
  queue = enqueueOfflineSyncOp(queue, {
    opKey: 'tasks:t1',
    collectionName: 'tasks',
    docId: 't1',
    action: 'update',
    data: { completed: true },
    queuedAt: '2026-05-01T10:01:00Z',
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].action, 'set');
  assert.equal(queue[0].data?.completed, true);
  assert.equal(queue[0].data?.notes, 'initial');
});
