import {
  BroadSubject,
  ChapterDifficulty,
  ChapterReadinessBreakdown,
  ChapterRecord,
  ClassLevel,
  DailyMcqLog,
  FeasibilityResult,
  MistakeEntry,
  PreparationIntelligenceSummary,
  RevisionItem,
  SmartRecommendation,
  StudySession,
  StudyTask,
  SubjectName,
  TestRecord,
  WeeklyReportSummary,
} from '../types/neet';

export function toLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toLocalDateStr(dt);
}

export function daysBetween(startDateStr: string, endDateStr: string): number {
  const [y1, m1, d1] = startDateStr.split('-').map(Number);
  const [y2, m2, d2] = endDateStr.split('-').map(Number);
  const a = new Date(y1, (m1 || 1) - 1, d1 || 1).getTime();
  const b = new Date(y2, (m2 || 1) - 1, d2 || 1).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatDurationClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesCompact(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

export function calculateChecklistSubscores(chapter: ChapterRecord): {
  theoryPct: number;
  lectureDone: boolean;
  ncertDone: boolean;
  notesDone: boolean;
  theoryDone: boolean;
  practicePct: number;
  pyqDone: boolean;
  revisionPct: number;
  topicsPct: number;
} {
  const c = chapter.checklist;
  const theoryCount =
    (c.theoryCompleted ? 1 : 0) +
    (c.lectureWatched ? 1 : 0) +
    (c.notesPrepared ? 1 : 0) +
    (c.ncertRead ? 1 : 0);
  const practiceCount =
    (c.basicQuestions ? 1 : 0) +
    (c.moduleQuestions ? 1 : 0) +
    (c.ncertQuestions ? 1 : 0) +
    (c.dppQuestions ? 1 : 0) +
    (c.pyqQuestions ? 1 : 0) +
    (c.additionalPractice ? 1 : 0);
  const revisionCount =
    (c.revision1 ? 1 : 0) +
    (c.revision2 ? 1 : 0) +
    (c.revision3 ? 1 : 0) +
    (c.finalRevision ? 1 : 0);

  const topicsTotal = chapter.topics.length;
  const topicsDone = chapter.topics.filter((t) => t.completed).length;

  return {
    theoryPct: Math.round((theoryCount / 4) * 100),
    lectureDone: c.lectureWatched,
    ncertDone: c.ncertRead,
    notesDone: c.notesPrepared,
    theoryDone: c.theoryCompleted,
    practicePct: Math.round((practiceCount / 6) * 100),
    pyqDone: c.pyqQuestions,
    revisionPct: Math.round((revisionCount / 4) * 100),
    topicsPct: topicsTotal > 0 ? Math.round((topicsDone / topicsTotal) * 100) : Math.round((theoryCount / 4) * 100),
  };
}

export function calculateChapterCompletion(chapter: ChapterRecord): number {
  const sub = calculateChecklistSubscores(chapter);
  if (chapter.topics.length > 0) {
    return Math.round(
      sub.theoryPct * 0.3 +
        sub.practicePct * 0.35 +
        sub.revisionPct * 0.2 +
        sub.topicsPct * 0.15
    );
  }
  return Math.round(sub.theoryPct * 0.35 + sub.practicePct * 0.4 + sub.revisionPct * 0.25);
}

export function calculateTestAccuracy(correct: number, incorrect: number): number {
  const attempted = correct + incorrect;
  if (attempted <= 0) return 0;
  return Math.round((correct / attempted) * 100);
}

export function calculateTestPercentage(obtained: number, maxMarks: number): number {
  if (maxMarks <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((obtained / maxMarks) * 100)));
}

export function calculateChapterReadiness(
  chapter: ChapterRecord,
  allTests: TestRecord[]
): ChapterReadinessBreakdown {
  const sub = calculateChecklistSubscores(chapter);
  const theoryScore = Math.round((sub.theoryPct / 100) * 25);
  const practiceScore = Math.round((sub.practicePct / 100) * 25);
  const revisionScore = Math.round((sub.revisionPct / 100) * 20);

  const chapterTests = allTests.filter(
    (t) => t.testCategory === 'chapter' && t.chapterId === chapter.id
  );
  let testScore = 0;
  const hasTests = chapterTests.length > 0;
  if (hasTests) {
    const avgPct =
      chapterTests.reduce(
        (acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks),
        0
      ) / chapterTests.length;
    testScore = Math.round((avgPct / 100) * 30);
  }

  return {
    total: theoryScore + practiceScore + revisionScore + testScore,
    theoryScore,
    practiceScore,
    revisionScore,
    testScore,
    hasTests,
  };
}

export function calculateSyllabusProgress(
  chapters: ChapterRecord[],
  filter?: { classLevel?: ClassLevel; subject?: SubjectName }
): {
  completionPct: number;
  completedCount: number;
  inProgressCount: number;
  notStartedCount: number;
  totalCount: number;
  totalMinutes: number;
} {
  const filtered = chapters.filter((c) => {
    if (filter?.classLevel && c.classLevel !== filter.classLevel) return false;
    if (filter?.subject && c.subject !== filter.subject) return false;
    return true;
  });

  if (filtered.length === 0) {
    return {
      completionPct: 0,
      completedCount: 0,
      inProgressCount: 0,
      notStartedCount: 0,
      totalCount: 0,
      totalMinutes: 0,
    };
  }

  const totalPct = filtered.reduce((acc, c) => acc + calculateChapterCompletion(c), 0);
  const completedCount = filtered.filter((c) => c.status === 'Completed').length;
  const inProgressCount = filtered.filter((c) => c.status === 'In Progress').length;
  const notStartedCount = filtered.filter((c) => c.status === 'Not Started').length;
  const totalMinutes = filtered.reduce((acc, c) => acc + (c.studyMinutes || 0), 0);

  return {
    completionPct: Math.round(totalPct / filtered.length),
    completedCount,
    inProgressCount,
    notStartedCount,
    totalCount: filtered.length,
    totalMinutes,
  };
}

export function calculateStudyStreak(sessions: StudySession[], todayStr: string): number {
  const activeDates = new Set(
    sessions.filter((s) => s.durationSeconds >= 60).map((s) => s.date)
  );
  if (activeDates.size === 0) return 0;

  let cursor = activeDates.has(todayStr) ? todayStr : addDays(todayStr, -1);
  if (!activeDates.has(cursor)) return 0;

  let streak = 0;
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

const DIFFICULTY_MULTIPLIER: Record<ChapterDifficulty, number> = {
  Easy: 0.95,
  Moderate: 1.05,
  Hard: 1.2,
};

export function calculateFeasibility(params: {
  availableStudyHours: number;
  plannedBreakMinutes: number;
  todayTasks: StudyTask[];
  backlogTasks: StudyTask[];
  chapters: ChapterRecord[];
  recentTasks: StudyTask[];
}): FeasibilityResult {
  const {
    availableStudyHours,
    plannedBreakMinutes,
    todayTasks,
    backlogTasks,
    chapters,
    recentTasks,
  } = params;

  const chapterMap = new Map(chapters.map((c) => [c.id, c]));
  const totalAvailableRaw = Math.max(30, Math.round(availableStudyHours * 60));
  const netAvailableMinutes = Math.max(30, totalAvailableRaw - Math.max(0, plannedBreakMinutes));

  const pendingToday = todayTasks.filter((t) => !t.completed);
  const plannedMinutes = todayTasks.reduce((acc, t) => acc + t.estimatedMinutes, 0);
  const remainingMinutesRaw = pendingToday.reduce((acc, t) => acc + t.estimatedMinutes, 0);

  // Calculate historical completion rate (fallback 0.85 when no history)
  const previousCompletionRate =
    recentTasks.length >= 3
      ? recentTasks.filter((t) => t.completed).length / recentTasks.length
      : 0.85;

  const paceBuffer = previousCompletionRate < 0.7 ? 1.15 : previousCompletionRate < 0.85 ? 1.05 : 1.0;
  const taskSwitchOverhead = Math.max(0, pendingToday.length - 1) * 5;

  const difficultyWeightedRemaining = pendingToday.reduce((acc, task) => {
    const ch = chapterMap.get(task.chapterId);
    const mult = ch ? DIFFICULTY_MULTIPLIER[ch.difficulty] : 1.05;
    return acc + task.estimatedMinutes * mult;
  }, 0);

  const backlogMinutes = backlogTasks
    .filter((t) => !t.completed)
    .reduce((acc, t) => acc + t.estimatedMinutes, 0);
  const backlogPressure = backlogMinutes > 180 ? Math.min(45, Math.round(backlogMinutes * 0.1)) : 0;

  const completedTodayMinutes = todayTasks
    .filter((t) => t.completed)
    .reduce((acc, t) => acc + (t.actualMinutes || t.estimatedMinutes), 0);

  const effectiveRequiredMinutes = Math.round(
    completedTodayMinutes + difficultyWeightedRemaining * paceBuffer + taskSwitchOverhead + backlogPressure
  );

  const utilizationRatio =
    netAvailableMinutes > 0 ? effectiveRequiredMinutes / netAvailableMinutes : 2;

  let verdict: FeasibilityResult['verdict'] = 'Realistic Plan';
  if (utilizationRatio > 1.08 || pendingToday.length > 9) {
    verdict = 'Overloaded Plan';
  } else if (utilizationRatio > 0.86 || pendingToday.length > 6) {
    verdict = 'Challenging Plan';
  }

  // Suggest deferring Low priority tasks first, then Medium priority if still overloaded
  const deferSuggestions: StudyTask[] = [];
  if (verdict === 'Overloaded Plan') {
    const excess = Math.max(0, effectiveRequiredMinutes - Math.round(netAvailableMinutes * 0.92));
    const candidates = [...pendingToday].sort((a, b) => {
      const rank = { Low: 0, Medium: 1, High: 2 };
      if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
      return b.estimatedMinutes - a.estimatedMinutes;
    });
    let saved = 0;
    for (const candidate of candidates) {
      if (saved >= excess) break;
      if (candidate.priority === 'High' && candidates.some((c) => c.priority !== 'High')) continue;
      deferSuggestions.push(candidate);
      saved += candidate.estimatedMinutes;
    }
  }

  const summary =
    verdict === 'Realistic Plan'
      ? `Fits comfortably within your ${formatMinutesCompact(netAvailableMinutes)} net study window (${Math.round(utilizationRatio * 100)}% load, ${Math.round(previousCompletionRate * 100)}% past completion rate).`
      : verdict === 'Challenging Plan'
      ? `Tight schedule at ${Math.round(utilizationRatio * 100)}% capacity factoring chapter difficulty and ${plannedBreakMinutes}m breaks. Stay strict with focus blocks.`
      : `Workload exceeds realistic capacity (${formatMinutesCompact(remainingMinutesRaw)} remaining across ${pendingToday.length} tasks, plus ${formatMinutesCompact(backlogMinutes)} in backlog). Consider moving ${deferSuggestions.length || 1} lower-priority task(s).`;

  return {
    verdict,
    plannedMinutes,
    effectiveRequiredMinutes,
    availableMinutes: netAvailableMinutes,
    breakMinutes: plannedBreakMinutes,
    utilizationRatio,
    summary,
    deferSuggestions,
  };
}

export interface ComparisonWindowStats {
  studyHours: number;
  questionsSolved: number;
  tasksCompleted: number;
  chaptersProgressed: number;
  revisionsCompleted: number;
}

export interface DailyComparisonResult {
  today: ComparisonWindowStats;
  yesterday: ComparisonWindowStats;
  avg7Days: ComparisonWindowStats;
  avg30Days: ComparisonWindowStats;
}

function summarizeDateSet(
  dates: Set<string>,
  divisor: number,
  sessions: StudySession[],
  tasks: StudyTask[],
  revisions: RevisionItem[]
): ComparisonWindowStats {
  const d = Math.max(1, divisor);
  const matchingSessions = sessions.filter((s) => dates.has(s.date));
  const matchingTasks = tasks.filter((t) => t.completed && dates.has(t.date));
  const matchingRevisions = revisions.filter(
    (r) => r.status === 'completed' && dates.has(r.completedDate)
  );

  const studySeconds = matchingSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const taskMinutes = matchingTasks.reduce((acc, t) => acc + (t.actualMinutes || 0), 0);
  const totalHours = (studySeconds / 3600 + (studySeconds === 0 ? taskMinutes / 60 : 0)) / d;

  const questions = matchingTasks.reduce((acc, t) => acc + (t.questionsSolved || 0), 0);
  const chaptersSet = new Set([
    ...matchingSessions.map((s) => `${s.date}_${s.chapterId}`),
    ...matchingTasks.map((t) => `${t.date}_${t.chapterId}`),
  ]);

  return {
    studyHours: Number(totalHours.toFixed(1)),
    questionsSolved: Math.round(questions / d),
    tasksCompleted: Number((matchingTasks.length / d).toFixed(1)),
    chaptersProgressed: Number((chaptersSet.size / d).toFixed(1)),
    revisionsCompleted: Number((matchingRevisions.length / d).toFixed(1)),
  };
}

export function calculateDailyComparison(params: {
  todayStr: string;
  sessions: StudySession[];
  tasks: StudyTask[];
  revisions: RevisionItem[];
}): DailyComparisonResult {
  const { todayStr, sessions, tasks, revisions } = params;
  const yesterdayStr = addDays(todayStr, -1);

  const prev7Dates = new Set<string>();
  for (let i = 1; i <= 7; i++) prev7Dates.add(addDays(todayStr, -i));

  const prev30Dates = new Set<string>();
  for (let i = 1; i <= 30; i++) prev30Dates.add(addDays(todayStr, -i));

  return {
    today: summarizeDateSet(new Set([todayStr]), 1, sessions, tasks, revisions),
    yesterday: summarizeDateSet(new Set([yesterdayStr]), 1, sessions, tasks, revisions),
    avg7Days: summarizeDateSet(prev7Dates, 7, sessions, tasks, revisions),
    avg30Days: summarizeDateSet(prev30Dates, 30, sessions, tasks, revisions),
  };
}

export function buildRevisionScheduleItems(params: {
  userId: string;
  chapter: ChapterRecord;
  topicName: string;
  baseDate: string;
  intervals: number[];
  notes?: string;
}): RevisionItem[] {
  const { userId, chapter, topicName, baseDate, intervals, notes = '' } = params;
  const cleanIntervals = Array.from(new Set(intervals.filter((n) => n >= 1 && n <= 365))).sort(
    (a, b) => a - b
  );
  const suffix = Date.now().toString(36);
  return cleanIntervals.map((intervalDay, idx) => ({
    id: `rev_${chapter.id}_d${intervalDay}_${suffix}_${idx}`,
    userId,
    classLevel: chapter.classLevel,
    subject: chapter.subject,
    chapterId: chapter.id,
    chapterName: chapter.name,
    topicName: topicName.trim(),
    scheduledDate: addDays(baseDate, intervalDay),
    intervalDay,
    status: 'pending',
    completedDate: '',
    recallRating: 0,
    notes,
  }));
}

export function buildBacklogRecoveryPlan(
  backlogTasks: StudyTask[],
  todayStr: string,
  dailyBacklogBudgetMinutes = 90
): Array<{ date: string; tasks: StudyTask[]; totalMinutes: number }> {
  const pending = backlogTasks
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return rank[a.priority] - rank[b.priority];
    });

  if (pending.length === 0) return [];

  const buckets: Array<{ date: string; tasks: StudyTask[]; totalMinutes: number }> = [];
  let dayOffset = 0;

  for (const task of pending) {
    let placed = false;
    for (const bucket of buckets) {
      if (bucket.totalMinutes + task.estimatedMinutes <= dailyBacklogBudgetMinutes) {
        bucket.tasks.push(task);
        bucket.totalMinutes += task.estimatedMinutes;
        placed = true;
        break;
      }
    }
    if (!placed) {
      dayOffset += 1;
      buckets.push({
        date: addDays(todayStr, dayOffset),
        tasks: [task],
        totalMinutes: task.estimatedMinutes,
      });
    }
  }
  return buckets;
}

export function generateSmartRecommendations(params: {
  todayStr: string;
  chapters: ChapterRecord[];
  tasks: StudyTask[];
  backlogTasks: StudyTask[];
  sessions: StudySession[];
  revisions: RevisionItem[];
  tests: TestRecord[];
  mistakes: MistakeEntry[];
}): SmartRecommendation[] {
  const { todayStr, chapters, tasks, backlogTasks, sessions, revisions, tests, mistakes } = params;
  const recs: SmartRecommendation[] = [];

  // 1. Overdue revisions
  const overdueRevs = revisions.filter((r) => r.status === 'pending' && r.scheduledDate < todayStr);
  if (overdueRevs.length > 0) {
    const first = overdueRevs[0];
    recs.push({
      id: `rec_rev_${first.chapterId}`,
      priority: 'high',
      category: 'revision',
      title: `Revise ${first.chapterName}`,
      detail: `${overdueRevs.length} overdue revision(s), starting with ${first.subject} (${first.chapterName}) scheduled on ${first.scheduledDate}.`,
      actionLabel: 'Open Revision Queue',
      targetPage: 'revision',
      chapterId: first.chapterId,
    });
  }

  // 2. Repeated mistake notebook topics
  const unresolvedMistakes = mistakes.filter((m) => m.status !== 'Resolved');
  const mistakeCountByChapter = new Map<string, { count: number; chapterName: string; subject: SubjectName }>();
  for (const m of unresolvedMistakes) {
    const prev = mistakeCountByChapter.get(m.chapterId);
    mistakeCountByChapter.set(m.chapterId, {
      count: (prev?.count || 0) + 1,
      chapterName: m.chapterName,
      subject: m.subject,
    });
  }
  const topMistakeEntry = Array.from(mistakeCountByChapter.entries()).sort(
    (a, b) => b[1].count - a[1].count
  )[0];
  if (topMistakeEntry && topMistakeEntry[1].count >= 2) {
    recs.push({
      id: `rec_mistake_${topMistakeEntry[0]}`,
      priority: 'high',
      category: 'mistakes',
      title: `Reattempt mistakes in ${topMistakeEntry[1].chapterName}`,
      detail: `${topMistakeEntry[1].count} unresolved mistakes logged in ${topMistakeEntry[1].subject}. Reviewing these prevents repeat negative marking.`,
      actionLabel: 'Review Mistakes',
      targetPage: 'mistakes',
      chapterId: topMistakeEntry[0],
    });
  }

  // 3. Low test score chapter
  const lowChapterTest = tests
    .filter((t) => t.testCategory === 'chapter' && calculateTestPercentage(t.marksObtained, t.maxMarks) < 60)
    .sort((a, b) => calculateTestPercentage(a.marksObtained, a.maxMarks) - calculateTestPercentage(b.marksObtained, b.maxMarks))[0];
  if (lowChapterTest) {
    const pct = calculateTestPercentage(lowChapterTest.marksObtained, lowChapterTest.maxMarks);
    recs.push({
      id: `rec_test_${lowChapterTest.chapterId}`,
      priority: 'high',
      category: 'practice',
      title: `Practise more questions in ${lowChapterTest.chapterName}`,
      detail: `Scored ${pct}% in "${lowChapterTest.testName}". Focus on NCERT back-exercises and PYQs before the next re-test.`,
      actionLabel: 'Open Chapter',
      targetPage: 'syllabus',
      chapterId: lowChapterTest.chapterId,
    });
  }

  // 4. Excessive pending tasks / backlog
  const pendingToday = tasks.filter((t) => t.date === todayStr && !t.completed);
  const pendingBacklog = backlogTasks.filter((t) => !t.completed);
  if (pendingToday.length > 7 || pendingBacklog.length > 4) {
    recs.push({
      id: 'rec_workload',
      priority: 'medium',
      category: 'workload',
      title: 'Reduce today’s workload & clear backlog steadily',
      detail: `You have ${pendingToday.length} pending tasks today and ${pendingBacklog.length} backlog items. Defer low-priority tasks so core chapters finish on time.`,
      actionLabel: 'Check Feasibility',
      targetPage: 'my-day',
    });
  }

  // 5. Chapters ready for testing (Theory + Practice done, no chapter test yet)
  const untestedReadyChapter = chapters.find((c) => {
    const sub = calculateChecklistSubscores(c);
    const hasTest = tests.some((t) => t.testCategory === 'chapter' && t.chapterId === c.id);
    return sub.theoryPct >= 75 && sub.practicePct >= 50 && !hasTest;
  });
  if (untestedReadyChapter) {
    recs.push({
      id: `rec_schedule_test_${untestedReadyChapter.id}`,
      priority: 'medium',
      category: 'testing',
      title: `Schedule a chapter test for ${untestedReadyChapter.name}`,
      detail: `Theory and question practice are well underway in ${untestedReadyChapter.subject}, but no chapter test is recorded yet.`,
      actionLabel: 'Log / Plan Test',
      targetPage: 'tests',
      chapterId: untestedReadyChapter.id,
    });
  }

  // 6. Subject study time balance (last 14 days)
  const cutoff14 = addDays(todayStr, -14);
  const recentSessions = sessions.filter((s) => s.date >= cutoff14);
  if (recentSessions.length >= 3) {
    const minutesBySubject: Record<SubjectName, number> = {
      Physics: 0,
      Chemistry: 0,
      Botany: 0,
      Zoology: 0,
    };
    for (const s of recentSessions) {
      minutesBySubject[s.subject] += Math.round(s.durationSeconds / 60);
    }
    const sorted = (Object.entries(minutesBySubject) as Array<[SubjectName, number]>).sort(
      (a, b) => a[1] - b[1]
    );
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    if (highest[1] > 60 && lowest[1] < highest[1] * 0.35) {
      recs.push({
        id: `rec_balance_${lowest[0]}`,
        priority: 'low',
        category: 'balance',
        title: `Increase study time for ${lowest[0]}`,
        detail: `${lowest[0]} received ${formatMinutesCompact(lowest[1])} in the last 14 days compared to ${formatMinutesCompact(highest[1])} for ${highest[0]}.`,
        actionLabel: 'Start Focus Block',
        targetPage: 'focus',
      });
    }
  }

  // 7. Chapters not revised recently
  const staleChapter = chapters.find(
    (c) =>
      c.status !== 'Not Started' &&
      c.lastStudiedDate &&
      daysBetween(c.lastStudiedDate, todayStr) >= 14 &&
      !c.checklist.revision1
  );
  if (staleChapter) {
    recs.push({
      id: `rec_stale_${staleChapter.id}`,
      priority: 'medium',
      category: 'revision',
      title: `Revisit ${staleChapter.name}`,
      detail: `Last studied ${daysBetween(staleChapter.lastStudiedDate, todayStr)} days ago (${staleChapter.lastStudiedDate}) without a logged revision.`,
      actionLabel: 'Schedule Revision',
      targetPage: 'revision',
      chapterId: staleChapter.id,
    });
  }

  return recs.slice(0, 6);
}

export function getRecentMonthBuckets(
  referenceDate: Date = new Date(),
  count = 3
): Array<{ prefix: string; label: string }> {
  const result: Array<{ prefix: string; label: string }> = [];
  for (let mAgo = count - 1; mAgo >= 0; mAgo--) {
    const dt = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - mAgo, 1);
    const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleDateString('en-US', { month: 'short' });
    result.push({ prefix, label });
  }
  return result;
}

export function getDefaultNeetExamDate(targetYear: number): string {
  const safeYear = Math.max(2025, Math.min(2040, Math.round(targetYear) || 2027));
  // NEET-UG is traditionally held on the first Sunday of May
  for (let day = 1; day <= 7; day++) {
    const dt = new Date(safeYear, 4, day);
    if (dt.getDay() === 0) {
      return toLocalDateStr(dt);
    }
  }
  return `${safeYear}-05-03`;
}

export function calculateCountdownParts(
  targetDateStr: string,
  now: Date = new Date()
): { days: number; hours: number; minutes: number; seconds: number; expired: boolean } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const [y, m, d] = targetDateStr.split('-').map(Number);
  // NEET's displayed start time is 2:00 PM in India Standard Time (UTC+05:30),
  // regardless of the device's configured timezone.
  const target = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 8, 30, 0, 0));
  const diffMs = target.getTime() - now.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
}

export function isChapterRevised(chapter: ChapterRecord, revisions: RevisionItem[]): boolean {
  const c = chapter.checklist;
  if (c.revision1 || c.revision2 || c.revision3 || c.finalRevision) return true;
  return revisions.some((r) => r.chapterId === chapter.id && r.status === 'completed');
}

export function getBroadSubject(subject: SubjectName): BroadSubject {
  if (subject === 'Botany' || subject === 'Zoology') return 'Biology';
  return subject;
}

export interface HeatmapCell {
  date: string;
  minutes: number;
  hours: number;
  level: 0 | 1 | 2 | 3 | 4;
  inFuture: boolean;
}

export interface StudyHeatmapResult {
  weeks: HeatmapCell[][];
  totalHours: number;
  activeDays: number;
  totalDays: number;
  consistencyPct: number;
}

export function buildStudyHeatmapData(
  sessions: StudySession[],
  todayStr: string,
  weekCount = 18
): StudyHeatmapResult {
  const minutesByDate = new Map<string, number>();
  for (const s of sessions) {
    const mins = Math.round(s.durationSeconds / 60);
    if (mins > 0) {
      minutesByDate.set(s.date, (minutesByDate.get(s.date) || 0) + mins);
    }
  }

  const [ty, tm, td] = todayStr.split('-').map(Number);
  const todayDt = new Date(ty, (tm || 1) - 1, td || 1);
  // Align end of grid to the Sunday of the current week (Mon=0 .. Sun=6)
  const jsDay = todayDt.getDay(); // 0=Sun..6=Sat
  const offsetFromMon = jsDay === 0 ? 6 : jsDay - 1;
  const currentWeekMonday = addDays(todayStr, -offsetFromMon);
  const startMonday = addDays(currentWeekMonday, -(weekCount - 1) * 7);

  const weeks: HeatmapCell[][] = [];
  let totalMinutes = 0;
  let activeDays = 0;
  let elapsedDays = 0;

  for (let w = 0; w < weekCount; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(startMonday, w * 7 + d);
      const inFuture = date > todayStr;
      const minutes = inFuture ? 0 : minutesByDate.get(date) || 0;
      const hours = Number((minutes / 60).toFixed(1));
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (minutes >= 360) level = 4;
      else if (minutes >= 180) level = 3;
      else if (minutes >= 60) level = 2;
      else if (minutes > 0) level = 1;

      if (!inFuture) {
        elapsedDays += 1;
        totalMinutes += minutes;
        if (minutes > 0) activeDays += 1;
      }

      col.push({ date, minutes, hours, level, inFuture });
    }
    weeks.push(col);
  }

  return {
    weeks,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    activeDays,
    totalDays: elapsedDays,
    consistencyPct: elapsedDays > 0 ? Math.round((activeDays / elapsedDays) * 100) : 0,
  };
}

export interface SubjectBalanceEntry {
  subject: BroadSubject;
  minutes: number;
  hours: number;
  sharePct: number;
  completionPct: number;
  completedCount: number;
  totalCount: number;
}

export function calculateSubjectBalance(
  sessions: StudySession[],
  chapters: ChapterRecord[]
): SubjectBalanceEntry[] {
  const sessionMins: Record<BroadSubject, number> = {
    Physics: 0,
    Chemistry: 0,
    Biology: 0,
  };
  for (const s of sessions) {
    const broad = getBroadSubject(s.subject);
    sessionMins[broad] += Math.round(s.durationSeconds / 60);
  }

  const totalSessionMins = sessionMins.Physics + sessionMins.Chemistry + sessionMins.Biology;
  const fallbackMins: Record<BroadSubject, number> = {
    Physics: 0,
    Chemistry: 0,
    Biology: 0,
  };
  if (totalSessionMins === 0) {
    for (const c of chapters) {
      fallbackMins[getBroadSubject(c.subject)] += c.studyMinutes || 0;
    }
  }

  const effectiveMins = totalSessionMins > 0 ? sessionMins : fallbackMins;
  const totalEffectiveMins =
    effectiveMins.Physics + effectiveMins.Chemistry + effectiveMins.Biology;

  return (['Physics', 'Chemistry', 'Biology'] as BroadSubject[]).map((broad) => {
    const subjChapters = chapters.filter((c) => getBroadSubject(c.subject) === broad);
    const completedCount = subjChapters.filter((c) => c.status === 'Completed').length;
    const totalCount = subjChapters.length;
    const completionPct =
      totalCount > 0
        ? Math.round(
            subjChapters.reduce((acc, c) => acc + calculateChapterCompletion(c), 0) / totalCount
          )
        : 0;
    const mins = effectiveMins[broad];
    return {
      subject: broad,
      minutes: mins,
      hours: Number((mins / 60).toFixed(1)),
      sharePct: totalEffectiveMins > 0 ? Math.round((mins / totalEffectiveMins) * 100) : 0,
      completionPct,
      completedCount,
      totalCount,
    };
  });
}

export function calculateWeeklyReport(params: {
  todayStr: string;
  sessions: StudySession[];
  chapters: ChapterRecord[];
  tasks: StudyTask[];
  revisions: RevisionItem[];
  mcqLogs: DailyMcqLog[];
}): WeeklyReportSummary {
  const { todayStr, sessions, chapters, tasks, revisions, mcqLogs } = params;
  const weekStart = addDays(todayStr, -6);
  const prevStart = addDays(todayStr, -13);
  const prevEnd = addDays(todayStr, -7);

  const weekSecs = sessions
    .filter((s) => s.date >= weekStart && s.date <= todayStr)
    .reduce((acc, s) => acc + s.durationSeconds, 0);
  const prevSecs = sessions
    .filter((s) => s.date >= prevStart && s.date <= prevEnd)
    .reduce((acc, s) => acc + s.durationSeconds, 0);

  const weekStudyHours = Number((weekSecs / 3600).toFixed(1));
  const prevWeekStudyHours = Number((prevSecs / 3600).toFixed(1));
  const studyHoursDelta = Number((weekStudyHours - prevWeekStudyHours).toFixed(1));

  const chaptersCompletedThisWeek = chapters.filter(
    (c) =>
      c.status === 'Completed' &&
      c.lastStudiedDate >= weekStart &&
      c.lastStudiedDate <= todayStr
  ).length;

  const touchedChapterIds = new Set<string>();
  sessions
    .filter((s) => s.date >= weekStart && s.date <= todayStr && s.chapterId)
    .forEach((s) => touchedChapterIds.add(s.chapterId));
  tasks
    .filter((t) => t.completed && t.date >= weekStart && t.date <= todayStr && t.chapterId)
    .forEach((t) => touchedChapterIds.add(t.chapterId));
  mcqLogs
    .filter((m) => m.date >= weekStart && m.date <= todayStr && m.chapterId)
    .forEach((m) => touchedChapterIds.add(m.chapterId));

  const weekMcqs = mcqLogs.filter((m) => m.date >= weekStart && m.date <= todayStr);
  const loggedAttempted = weekMcqs.reduce((acc, m) => acc + m.attempted, 0);
  const loggedCorrect = weekMcqs.reduce((acc, m) => acc + m.correct, 0);
  const taskQuestions = tasks
    .filter((t) => t.completed && t.date >= weekStart && t.date <= todayStr)
    .reduce((acc, t) => acc + (t.questionsSolved || 0), 0);

  const mcqsAttempted = loggedAttempted > 0 ? loggedAttempted : taskQuestions;
  const mcqsCorrect = loggedCorrect;
  const mcqAccuracyPct =
    loggedAttempted > 0 ? Math.round((loggedCorrect / loggedAttempted) * 100) : 0;

  const tasksCompleted = tasks.filter(
    (t) => t.completed && t.date >= weekStart && t.date <= todayStr
  ).length;
  const revisionsCompleted = revisions.filter(
    (r) => r.status === 'completed' && r.completedDate >= weekStart && r.completedDate <= todayStr
  ).length;

  return {
    weekStudyHours,
    prevWeekStudyHours,
    studyHoursDelta,
    chaptersCompletedThisWeek,
    chaptersProgressedThisWeek: touchedChapterIds.size,
    mcqsAttempted,
    mcqsCorrect,
    mcqAccuracyPct,
    tasksCompleted,
    revisionsCompleted,
  };
}

export function calculatePreparationIntelligence(params: {
  todayStr: string;
  chapters: ChapterRecord[];
  sessions: StudySession[];
  revisions: RevisionItem[];
  tests: TestRecord[];
  mistakes: MistakeEntry[];
}): PreparationIntelligenceSummary {
  const { todayStr, chapters, sessions, revisions, tests, mistakes } = params;

  // 1. Subjects requiring more attention (syllabus lag or low recent study share)
  const recentCutoff = addDays(todayStr, -29);
  const recentSessions = sessions.filter((s) => s.date >= recentCutoff);
  const balance = calculateSubjectBalance(
    recentSessions.length > 0 ? recentSessions : sessions,
    chapters
  );
  const totalMinsAll = balance.reduce((acc, b) => acc + b.minutes, 0);
  const subjectsNeedingAttention = balance
    .map((b) => {
      const targetShare = b.subject === 'Biology' ? 40 : 30;
      const shareDeficit = totalMinsAll >= 120 ? targetShare - b.sharePct : 0;
      const lagScore = (100 - b.completionPct) + Math.max(0, shareDeficit) * 1.5;
      let reason = `${b.completionPct}% syllabus complete`;
      if (totalMinsAll >= 120 && b.sharePct < targetShare - 8) {
        reason = `${b.sharePct}% of recent study time (${b.completionPct}% syllabus complete)`;
      } else if (b.completionPct < 40) {
        reason = `Only ${b.completionPct}% syllabus completion (${b.completedCount}/${b.totalCount} chapters)`;
      }
      return {
        subject: b.subject,
        completionPct: b.completionPct,
        studySharePct: b.sharePct,
        reason,
        lagScore,
      };
    })
    .sort((a, b) => b.lagScore - a.lagScore)
    .slice(0, 2)
    .map(({ subject, completionPct, studySharePct, reason }) => ({
      subject,
      completionPct,
      studySharePct,
      reason,
    }));

  // 2. Chapters pending revision (overdue/due revisions or studied >= 10d ago without revision)
  const pendingMap = new Map<
    string,
    { chapterId: string; chapterName: string; subject: SubjectName; reason: string; priority: number }
  >();
  for (const r of revisions) {
    if (r.status === 'pending' && r.scheduledDate <= todayStr) {
      const overdueDays = daysBetween(r.scheduledDate, todayStr);
      const existing = pendingMap.get(r.chapterId);
      if (!existing || overdueDays > existing.priority) {
        pendingMap.set(r.chapterId, {
          chapterId: r.chapterId,
          chapterName: r.chapterName,
          subject: r.subject,
          reason:
            overdueDays > 0
              ? `Revision overdue by ${overdueDays}d (Day ${r.intervalDay})`
              : `Revision due today (Day ${r.intervalDay})`,
          priority: overdueDays + 10,
        });
      }
    }
  }
  for (const ch of chapters) {
    if (pendingMap.has(ch.id)) continue;
    if (
      ch.status !== 'Not Started' &&
      ch.lastStudiedDate &&
      daysBetween(ch.lastStudiedDate, todayStr) >= 10 &&
      !isChapterRevised(ch, revisions)
    ) {
      const dAgo = daysBetween(ch.lastStudiedDate, todayStr);
      pendingMap.set(ch.id, {
        chapterId: ch.id,
        chapterName: ch.name,
        subject: ch.subject,
        reason: `Studied ${dAgo}d ago with no revision recorded`,
        priority: dAgo,
      });
    }
  }
  const chaptersPendingRevision = Array.from(pendingMap.values())
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 5)
    .map(({ chapterId, chapterName, subject, reason }) => ({
      chapterId,
      chapterName,
      subject,
      reason,
    }));

  // 3. Weak chapters based on mock/chapter test accuracy & score (plus unresolved mistakes tie-in)
  const chapterTestAgg = new Map<
    string,
    {
      chapterId: string;
      chapterName: string;
      subject: SubjectName;
      accSum: number;
      scoreSum: number;
      count: number;
    }
  >();
  for (const t of tests) {
    if (t.testCategory === 'chapter' && t.chapterId) {
      const acc = calculateTestAccuracy(t.correctAnswers, t.incorrectAnswers);
      const score = calculateTestPercentage(t.marksObtained, t.maxMarks);
      const prev = chapterTestAgg.get(t.chapterId);
      chapterTestAgg.set(t.chapterId, {
        chapterId: t.chapterId,
        chapterName: t.chapterName,
        subject: t.subject === 'Full Syllabus' ? 'Physics' : t.subject,
        accSum: (prev?.accSum || 0) + acc,
        scoreSum: (prev?.scoreSum || 0) + score,
        count: (prev?.count || 0) + 1,
      });
    }
  }
  const weakChaptersByAccuracy = Array.from(chapterTestAgg.values())
    .map((entry) => ({
      chapterId: entry.chapterId,
      chapterName: entry.chapterName,
      subject: entry.subject,
      accuracyPct: Math.round(entry.accSum / entry.count),
      scorePct: Math.round(entry.scoreSum / entry.count),
    }))
    .filter((item) => item.accuracyPct < 80 || item.scorePct < 70)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || a.scorePct - b.scorePct)
    .slice(0, 5);

  // If no chapter tests under 80%, surface chapters with >= 2 unresolved mistakes as diagnostic fallback?
  // Keep weakChaptersByAccuracy focused on test accuracy so it stays strictly factual.
  void mistakes;

  // 4. 30-day study consistency
  const activeDates30 = new Set(
    sessions
      .filter((s) => s.durationSeconds >= 60 && s.date >= recentCutoff && s.date <= todayStr)
      .map((s) => s.date)
  );
  const activeDaysLast30 = activeDates30.size;
  const consistency30dPct = Math.round((activeDaysLast30 / 30) * 100);

  // 5. Performance improvement over time
  const mockSorted = tests
    .filter((t) => t.testCategory === 'mock')
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const series =
    mockSorted.length >= 2
      ? mockSorted
      : tests.slice().sort((a, b) => a.date.localeCompare(b.date));

  let performanceDeltaPct: number | null = null;
  let performanceTrendLabel = 'Log at least 2 tests to measure score progression over time.';
  if (series.length >= 2) {
    const mid = Math.floor(series.length / 2);
    const earlier = series.slice(0, mid);
    const recent = series.slice(mid);
    const avgEarlier =
      earlier.reduce((acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks), 0) /
      earlier.length;
    const avgRecent =
      recent.reduce((acc, t) => acc + calculateTestPercentage(t.marksObtained, t.maxMarks), 0) /
      recent.length;
    performanceDeltaPct = Math.round(avgRecent - avgEarlier);
    if (performanceDeltaPct > 0) {
      performanceTrendLabel = `Up +${performanceDeltaPct}% across recent ${mockSorted.length >= 2 ? 'mock tests' : 'tests'} (${Math.round(avgEarlier)}% → ${Math.round(avgRecent)}%).`;
    } else if (performanceDeltaPct < 0) {
      performanceTrendLabel = `Down ${performanceDeltaPct}% across recent ${mockSorted.length >= 2 ? 'mock tests' : 'tests'} (${Math.round(avgEarlier)}% → ${Math.round(avgRecent)}%).`;
    } else {
      performanceTrendLabel = `Steady at ${Math.round(avgRecent)}% average across recent tests.`;
    }
  }

  return {
    subjectsNeedingAttention,
    chaptersPendingRevision,
    weakChaptersByAccuracy,
    consistency30dPct,
    activeDaysLast30,
    performanceDeltaPct,
    performanceTrendLabel,
  };
}

