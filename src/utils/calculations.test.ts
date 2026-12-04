import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBacklogRecoveryPlan,
  buildRevisionScheduleItems,
  buildStudyHeatmapData,
  calculateChapterCompletion,
  calculateChapterReadiness,
  calculateCountdownParts,
  calculateDailyComparison,
  calculateFeasibility,
  calculatePreparationIntelligence,
  calculateStudyStreak,
  calculateSubjectBalance,
  calculateTestAccuracy,
  calculateTestPercentage,
  calculateWeeklyReport,
  generateSmartRecommendations,
  getDefaultNeetExamDate,
  getRecentMonthBuckets,
  isChapterRevised,
} from './calculations';
import { EMPTY_CHECKLIST } from '../data/neetSyllabus';
import {
  ChapterRecord,
  DailyMcqLog,
  MistakeEntry,
  RevisionItem,
  StudySession,
  StudyTask,
  TestRecord,
} from '../types/neet';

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

test('getDefaultNeetExamDate picks first Sunday of May and calculateCountdownParts computes remaining time', () => {
  assert.equal(getDefaultNeetExamDate(2027), '2027-05-02');
  const now = new Date(Date.UTC(2027, 4, 1, 8, 30, 0)); // May 1, 2027 14:00 IST (1 day before exam)
  const parts = calculateCountdownParts('2027-05-02', now);
  assert.equal(parts.expired, false);
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 0);

  const oneSecondBeforeStart = calculateCountdownParts(
    '2027-05-02',
    new Date(Date.UTC(2027, 4, 2, 8, 29, 59))
  );
  assert.deepEqual(oneSecondBeforeStart, {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 1,
    expired: false,
  });

  const atStart = calculateCountdownParts('2027-05-02', new Date(Date.UTC(2027, 4, 2, 8, 30)));
  assert.equal(atStart.expired, true);
  const past = calculateCountdownParts('2025-05-04', new Date(2026, 0, 1));
  assert.equal(past.expired, true);
});

test('isChapterRevised detects checklist revision or completed revision item', () => {
  const unrevised = makeChapter({ status: 'Completed' });
  assert.equal(isChapterRevised(unrevised, []), false);

  const checklistRevised = makeChapter({
    status: 'Completed',
    checklist: { ...EMPTY_CHECKLIST, revision1: true },
  });
  assert.equal(isChapterRevised(checklistRevised, []), true);

  const queueRevised: RevisionItem = {
    id: 'r1',
    userId: 'u1',
    classLevel: '11',
    subject: 'Physics',
    chapterId: 'p11_laws_motion',
    chapterName: 'Laws of Motion',
    topicName: '',
    scheduledDate: '2026-12-01',
    intervalDay: 1,
    status: 'completed',
    completedDate: '2026-12-01',
    recallRating: 4,
    notes: '',
  };
  assert.equal(isChapterRevised(unrevised, [queueRevised]), true);
});

test('buildStudyHeatmapData builds aligned weeks and calculates active days consistency', () => {
  const sessions: StudySession[] = [
    {
      id: 's1',
      userId: 'u1',
      date: '2026-12-02',
      startTime: '08:00',
      endTime: '12:30',
      durationSeconds: 16200, // 4.5h -> level 3
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: '',
      activity: 'Study theory',
      mode: 'pomodoro',
      notes: '',
    },
    {
      id: 's2',
      userId: 'u1',
      date: '2026-12-01',
      startTime: '08:00',
      endTime: '14:30',
      durationSeconds: 23400, // 6.5h -> level 4
      classLevel: '11',
      subject: 'Botany',
      chapterId: 'b11_cell',
      chapterName: 'Cell',
      topicName: '',
      activity: 'Read NCERT',
      mode: 'stopwatch',
      notes: '',
    },
  ];
  const hm = buildStudyHeatmapData(sessions, '2026-12-02', 4);
  assert.equal(hm.weeks.length, 4);
  assert.equal(hm.activeDays, 2);
  assert.equal(hm.totalHours, 11);
  const dec2 = hm.weeks.flat().find((c) => c.date === '2026-12-02');
  const dec1 = hm.weeks.flat().find((c) => c.date === '2026-12-01');
  assert.equal(dec2?.level, 3);
  assert.equal(dec1?.level, 4);
});

test('calculateSubjectBalance groups Botany + Zoology into Biology and computes share %', () => {
  const chapters: ChapterRecord[] = [
    makeChapter({ id: 'p1', subject: 'Physics', status: 'Completed' }),
    makeChapter({ id: 'c1', subject: 'Chemistry', status: 'Not Started' }),
    makeChapter({ id: 'b1', subject: 'Botany', status: 'Completed' }),
    makeChapter({ id: 'z1', subject: 'Zoology', status: 'In Progress' }),
  ];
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
      chapterId: 'p1',
      chapterName: 'P1',
      topicName: '',
      activity: 'Study theory',
      mode: 'pomodoro',
      notes: '',
    },
    {
      id: 's2',
      userId: 'u1',
      date: '2026-12-02',
      startTime: '10:00',
      endTime: '12:00',
      durationSeconds: 7200,
      classLevel: '11',
      subject: 'Botany',
      chapterId: 'b1',
      chapterName: 'B1',
      topicName: '',
      activity: 'Read NCERT',
      mode: 'pomodoro',
      notes: '',
    },
    {
      id: 's3',
      userId: 'u1',
      date: '2026-12-02',
      startTime: '14:00',
      endTime: '15:00',
      durationSeconds: 3600,
      classLevel: '11',
      subject: 'Zoology',
      chapterId: 'z1',
      chapterName: 'Z1',
      topicName: '',
      activity: 'Read NCERT',
      mode: 'pomodoro',
      notes: '',
    },
  ];
  const bal = calculateSubjectBalance(sessions, chapters);
  const phy = bal.find((b) => b.subject === 'Physics');
  const bio = bal.find((b) => b.subject === 'Biology');
  assert.equal(phy?.sharePct, 25);
  assert.equal(bio?.sharePct, 75);
  assert.equal(bio?.hours, 3);
  assert.equal(bio?.totalCount, 2);
});

test('calculateWeeklyReport and calculatePreparationIntelligence compute accurate metrics and trends', () => {
  const chPhy = makeChapter({
    id: 'p1',
    subject: 'Physics',
    name: 'Laws of Motion',
    status: 'In Progress',
    lastStudiedDate: '2026-11-15',
  });
  const chChem = makeChapter({
    id: 'c1',
    subject: 'Chemistry',
    name: 'Equilibrium',
    status: 'Completed',
    lastStudiedDate: '2026-12-01',
  });
  const sessions: StudySession[] = [
    {
      id: 's_curr',
      userId: 'u1',
      date: '2026-12-02',
      startTime: '08:00',
      endTime: '11:00',
      durationSeconds: 10800, // 3h
      classLevel: '11',
      subject: 'Chemistry',
      chapterId: 'c1',
      chapterName: 'Equilibrium',
      topicName: '',
      activity: 'Solve questions',
      mode: 'pomodoro',
      notes: '',
    },
    {
      id: 's_prev',
      userId: 'u1',
      date: '2026-11-22',
      startTime: '08:00',
      endTime: '09:00',
      durationSeconds: 3600, // 1h
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p1',
      chapterName: 'Laws of Motion',
      topicName: '',
      activity: 'Study theory',
      mode: 'pomodoro',
      notes: '',
    },
  ];
  const mcqLogs: DailyMcqLog[] = [
    {
      id: 'm1',
      date: '2026-12-02',
      subject: 'Chemistry',
      chapterId: 'c1',
      chapterName: 'Equilibrium',
      attempted: 50,
      correct: 40,
      incorrect: 10,
      notes: '',
      createdAt: '2026-12-02T10:00:00Z',
    },
  ];
  const tests: TestRecord[] = [
    {
      id: 't_mock_1',
      userId: 'u1',
      testCategory: 'mock',
      testName: 'Mock 1',
      date: '2026-11-10',
      classLevel: 'All',
      subject: 'Full Syllabus',
      chapterId: '',
      chapterName: '',
      physicsMarks: 90,
      chemistryMarks: 100,
      biologyMarks: 250,
      marksObtained: 440,
      maxMarks: 720,
      correctAnswers: 115,
      incorrectAnswers: 20,
      unattempted: 45,
      timeTakenMinutes: 180,
      notes: '',
    },
    {
      id: 't_mock_2',
      userId: 'u1',
      testCategory: 'mock',
      testName: 'Mock 2',
      date: '2026-12-01',
      classLevel: 'All',
      subject: 'Full Syllabus',
      chapterId: '',
      chapterName: '',
      physicsMarks: 130,
      chemistryMarks: 140,
      biologyMarks: 310,
      marksObtained: 580,
      maxMarks: 720,
      correctAnswers: 150,
      incorrectAnswers: 20,
      unattempted: 10,
      timeTakenMinutes: 180,
      notes: '',
    },
    {
      id: 't_ch_weak',
      userId: 'u1',
      testCategory: 'chapter',
      testName: 'NLM Drill',
      date: '2026-11-28',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p1',
      chapterName: 'Laws of Motion',
      physicsMarks: 80,
      chemistryMarks: 0,
      biologyMarks: 0,
      marksObtained: 80,
      maxMarks: 180,
      correctAnswers: 22,
      incorrectAnswers: 18,
      unattempted: 5,
      timeTakenMinutes: 45,
      notes: '',
    },
  ];

  const report = calculateWeeklyReport({
    todayStr: '2026-12-02',
    sessions,
    chapters: [chPhy, chChem],
    tasks: [],
    revisions: [],
    mcqLogs,
  });
  assert.equal(report.weekStudyHours, 3);
  assert.equal(report.prevWeekStudyHours, 1);
  assert.equal(report.studyHoursDelta, 2);
  assert.equal(report.chaptersCompletedThisWeek, 1);
  assert.equal(report.mcqsAttempted, 50);
  assert.equal(report.mcqAccuracyPct, 80);

  const intel = calculatePreparationIntelligence({
    todayStr: '2026-12-02',
    chapters: [chPhy, chChem],
    sessions,
    revisions: [],
    tests,
    mistakes: [],
  });
  assert.equal(intel.weakChaptersByAccuracy.length, 1);
  assert.equal(intel.weakChaptersByAccuracy[0].chapterId, 'p1');
  assert.equal(intel.chaptersPendingRevision.some((c) => c.chapterId === 'p1'), true);
  assert.ok((intel.performanceDeltaPct || 0) > 15);
});

