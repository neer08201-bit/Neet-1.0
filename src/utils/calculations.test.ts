import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBacklogRecoveryPlan,
  buildRevisionScheduleItems,
  calculateChapterCompletion,
  calculateChapterReadiness,
  calculateDailyComparison,
  calculateFeasibility,
  calculateStudyStreak,
  calculateTestAccuracy,
  calculateTestPercentage,
  generateSmartRecommendations,
  getRecentMonthBuckets,
} from './calculations';
import { EMPTY_CHECKLIST } from '../data/neetSyllabus';
import { ChapterRecord, MistakeEntry, RevisionItem, StudySession, StudyTask, TestRecord } from '../types/neet';

function makeChapter(overrides: Partial<ChapterRecord> = {}): ChapterRecord {
  return {
    id: 'p11_laws_motion',
    userId: 'u1',
    classLevel: '11',
    subject: 'Physics',
    name: 'Laws of Motion',
    order: 4,
    estimatedHours: 16,
    difficulty: 'Hard',
    status: 'Not Started',
    studyMinutes: 0,
    questionsSolved: 0,
    lastStudiedDate: '',
    nextRevisionDate: '',
    topics: [
      { id: 't1', name: 'Newton Laws', completed: false },
      { id: 't2', name: 'Friction', completed: false },
    ],
    checklist: { ...EMPTY_CHECKLIST },
    ...overrides,
  };
}

test('calculateChapterCompletion never marks 100% from a single activity', () => {
  const ch = makeChapter({
    checklist: { ...EMPTY_CHECKLIST, lectureWatched: true },
  });
  const pct = calculateChapterCompletion(ch);
  assert.ok(pct > 0 && pct < 20, `Expected small partial completion, got ${pct}`);
});

test('calculateChapterReadiness uses 25% theory, 25% practice, 20% revision, 30% tests', () => {
  const ch = makeChapter({
    checklist: {
      theoryCompleted: true,
      lectureWatched: true,
      notesPrepared: true,
      ncertRead: true,
      basicQuestions: true,
      moduleQuestions: true,
      ncertQuestions: true,
      dppQuestions: false,
      pyqQuestions: false,
      additionalPractice: false,
      revision1: true,
      revision2: true,
      revision3: false,
      finalRevision: false,
    },
  });
  const tests: TestRecord[] = [
    {
      id: 'test1',
      userId: 'u1',
      testCategory: 'chapter',
      testName: 'Laws Quiz',
      date: '2026-12-01',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      physicsMarks: 144,
      chemistryMarks: 0,
      biologyMarks: 0,
      marksObtained: 144,
      maxMarks: 180,
      correctAnswers: 38,
      incorrectAnswers: 8,
      unattempted: 4,
      timeTakenMinutes: 45,
      notes: '',
    },
  ];
  const r = calculateChapterReadiness(ch, tests);
  assert.equal(r.theoryScore, 25);
  assert.equal(r.practiceScore, 13); // round(50% * 25) = 13
  assert.equal(r.revisionScore, 10); // 50% * 20 = 10
  assert.equal(r.testScore, 24); // 80% * 30 = 24
  assert.equal(r.total, 72);
  assert.equal(r.hasTests, true);
});

test('calculateFeasibility flags Overloaded Plan and recommends low-priority tasks first', () => {
  const ch = makeChapter();
  const tasks: StudyTask[] = [
    {
      id: 't1',
      userId: 'u1',
      date: '2026-12-02',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: 'Friction',
      taskType: 'Solve PYQs',
      estimatedMinutes: 180,
      actualMinutes: 0,
      priority: 'High',
      deadline: '',
      completed: false,
      isBacklog: false,
      originalDate: '',
      notes: '',
      questionsSolved: 0,
    },
    {
      id: 't2',
      userId: 'u1',
      date: '2026-12-02',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: 'Extra notes',
      taskType: 'Prepare notes',
      estimatedMinutes: 150,
      actualMinutes: 0,
      priority: 'Low',
      deadline: '',
      completed: false,
      isBacklog: false,
      originalDate: '',
      notes: '',
      questionsSolved: 0,
    },
  ];
  const res = calculateFeasibility({
    availableStudyHours: 4,
    plannedBreakMinutes: 30,
    todayTasks: tasks,
    backlogTasks: [],
    chapters: [ch],
    recentTasks: [],
  });
  assert.equal(res.verdict, 'Overloaded Plan');
  assert.equal(res.deferSuggestions.length, 1);
  assert.equal(res.deferSuggestions[0].id, 't2');
});

test('calculateStudyStreak counts consecutive active days up to today or yesterday', () => {
  const sessions: StudySession[] = [
    {
      id: 's1',
      userId: 'u1',
      date: '2026-12-02',
      startTime: '08:00',
      endTime: '09:00',
      durationSeconds: 3600,
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      activity: 'Study theory',
      mode: 'stopwatch',
      notes: '',
    },
    {
      id: 's2',
      userId: 'u1',
      date: '2026-12-01',
      startTime: '08:00',
      endTime: '09:00',
      durationSeconds: 3600,
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      activity: 'Study theory',
      mode: 'stopwatch',
      notes: '',
    },
    {
      id: 's3',
      userId: 'u1',
      date: '2026-11-29',
      startTime: '08:00',
      endTime: '09:00',
      durationSeconds: 3600,
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      activity: 'Study theory',
      mode: 'stopwatch',
      notes: '',
    },
  ];
  assert.equal(calculateStudyStreak(sessions, '2026-12-02'), 2);
});

test('buildRevisionScheduleItems schedules custom and default intervals accurately', () => {
  const ch = makeChapter();
  const items = buildRevisionScheduleItems({
    userId: 'u1',
    chapter: ch,
    topicName: 'Friction',
    baseDate: '2026-12-02',
    intervals: [1, 3, 7, 14, 30],
  });
  assert.equal(items.length, 5);
  assert.equal(items[0].scheduledDate, '2026-12-03');
  assert.equal(items[2].scheduledDate, '2026-12-09');
  assert.equal(items[4].scheduledDate, '2027-01-01');
});

test('calculateTestAccuracy & calculateTestPercentage compute accurate values', () => {
  assert.equal(calculateTestAccuracy(40, 10), 80);
  assert.equal(calculateTestPercentage(540, 720), 75);
});

test('buildBacklogRecoveryPlan spreads tasks without exceeding daily budget', () => {
  const tasks: StudyTask[] = [
    {
      id: 'b1',
      userId: 'u1',
      date: '2026-11-30',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      taskType: 'Solve questions',
      estimatedMinutes: 60,
      actualMinutes: 0,
      priority: 'High',
      deadline: '',
      completed: false,
      isBacklog: true,
      originalDate: '2026-11-30',
      notes: '',
      questionsSolved: 0,
    },
    {
      id: 'b2',
      userId: 'u1',
      date: '2026-11-30',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      taskType: 'Revise chapter',
      estimatedMinutes: 60,
      actualMinutes: 0,
      priority: 'Medium',
      deadline: '',
      completed: false,
      isBacklog: true,
      originalDate: '2026-11-30',
      notes: '',
      questionsSolved: 0,
    },
  ];
  const plan = buildBacklogRecoveryPlan(tasks, '2026-12-02', 90);
  assert.equal(plan.length, 2);
  assert.equal(plan[0].date, '2026-12-03');
  assert.equal(plan[1].date, '2026-12-04');
});

test('calculateDailyComparison and generateSmartRecommendations produce coherent output', () => {
  const ch = makeChapter({ lastStudiedDate: '2026-11-10', status: 'In Progress' });
  const rev: RevisionItem = {
    id: 'r1',
    userId: 'u1',
    classLevel: '11',
    subject: 'Physics',
    chapterId: 'p11_laws_motion',
    chapterName: 'Laws of Motion',
    topicName: 'Friction',
    scheduledDate: '2026-11-30',
    intervalDay: 1,
    status: 'pending',
    completedDate: '',
    recallRating: 0,
    notes: '',
  };
  const mistakes: MistakeEntry[] = [
    {
      id: 'm1',
      userId: 'u1',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicOrQuestion: 'Q1',
      category: 'Conceptual mistake',
      explanation: '',
      correctConcept: '',
      dateRecorded: '2026-12-01',
      status: 'Needs Revision',
    },
    {
      id: 'm2',
      userId: 'u1',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicOrQuestion: 'Q2',
      category: 'Forgotten formula',
      explanation: '',
      correctConcept: '',
      dateRecorded: '2026-12-01',
      status: 'Reattempted',
    },
  ];
  const comp = calculateDailyComparison({
    todayStr: '2026-12-02',
    sessions: [],
    tasks: [],
    revisions: [rev],
  });
  assert.equal(comp.today.studyHours, 0);

  const recs = generateSmartRecommendations({
    todayStr: '2026-12-02',
    chapters: [ch],
    tasks: [],
    backlogTasks: [],
    sessions: [],
    revisions: [rev],
    tests: [],
    mistakes,
  });
  assert.ok(recs.some((r) => r.category === 'revision'));
  assert.ok(recs.some((r) => r.category === 'mistakes'));
});

test('getRecentMonthBuckets handles 31st day of month without skipping February', () => {
  const march31 = new Date(2026, 2, 31); // March 31, 2026
  const buckets = getRecentMonthBuckets(march31, 3);
  assert.deepEqual(
    buckets.map((b) => b.prefix),
    ['2026-01', '2026-02', '2026-03']
  );
});

