import {
  MistakeEntry,
  ResourceItem,
  RevisionItem,
  StudySession,
  StudyTask,
  TestRecord,
  UserProfile,
} from '../types/neet';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

export function sanitizeText(value: string, maxLength: number): string {
  return (value ?? '').trim().slice(0, maxLength);
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeUserProfileForSave(profile: UserProfile): UserProfile {
  return {
    ...profile,
    uid: sanitizeText(profile.uid, 128),
    displayName: sanitizeText(profile.displayName, 100) || 'NEET Aspirant',
    email: sanitizeText(profile.email, 200),
    prepStartDate: /^\d{4}-\d{2}-\d{2}$/.test(profile.prepStartDate)
      ? profile.prepStartDate
      : new Date().toISOString().slice(0, 10),
    targetYear: clampInt(profile.targetYear, 2024, 2035),
    dailyStudyGoalHours: clampNumber(profile.dailyStudyGoalHours, 0.5, 18),
    weeklyStudyGoalHours: clampNumber(profile.weeklyStudyGoalHours, 1, 126),
    preferredSessionMinutes: clampInt(profile.preferredSessionMinutes, 10, 240),
    pomodoroFocusMinutes: clampInt(profile.pomodoroFocusMinutes, 10, 120),
    pomodoroShortBreakMinutes: clampInt(profile.pomodoroShortBreakMinutes, 1, 30),
    pomodoroLongBreakMinutes: clampInt(profile.pomodoroLongBreakMinutes, 5, 60),
    revisionIntervals: (profile.revisionIntervals?.length ? profile.revisionIntervals : [1, 3, 7, 14, 30])
      .slice(0, 10)
      .map((d) => clampInt(d, 1, 365)),
    theme: profile.theme === 'dark' ? 'dark' : 'light',
    notificationsEnabled: Boolean(profile.notificationsEnabled),
  };
}

export function validateTaskInput(input: {
  chapterId: string;
  chapterName: string;
  estimatedMinutes: number;
  date: string;
}): string | null {
  if (!input.chapterId || !input.chapterName.trim()) {
    return 'Please select a chapter for this task.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return 'Please enter a valid date (YYYY-MM-DD).';
  }
  if (!Number.isFinite(input.estimatedMinutes) || input.estimatedMinutes < 5 || input.estimatedMinutes > 720) {
    return 'Estimated duration must be between 5 and 720 minutes.';
  }
  return null;
}

export function validateTestInput(input: {
  testName: string;
  maxMarks: number;
  marksObtained: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
}): string | null {
  if (!input.testName.trim()) {
    return 'Test name is required.';
  }
  if (!Number.isFinite(input.maxMarks) || input.maxMarks <= 0 || input.maxMarks > 1000) {
    return 'Maximum marks must be between 1 and 1000.';
  }
  if (!Number.isFinite(input.marksObtained) || input.marksObtained > input.maxMarks || input.marksObtained < -360) {
    return 'Marks obtained cannot exceed maximum marks.';
  }
  if (input.correctAnswers < 0 || input.incorrectAnswers < 0 || input.unattempted < 0) {
    return 'Question counts cannot be negative.';
  }
  return null;
}

export function validateMistakeInput(input: {
  chapterId: string;
  topicOrQuestion: string;
}): string | null {
  if (!input.chapterId) {
    return 'Please select a chapter.';
  }
  if (!input.topicOrQuestion.trim()) {
    return 'Please enter the question summary or topic.';
  }
  return null;
}

export function validateResourceInput(input: {
  chapterId: string;
  title: string;
  type: ResourceItem['type'];
  url: string;
  content: string;
  fileName: string;
}): string | null {
  if (!input.chapterId) return 'Please select a chapter.';
  if (!input.title.trim()) return 'Resource title is required.';
  if (input.type === 'link' && !input.url.trim()) return 'Please provide a lecture or resource URL.';
  if ((input.type === 'note' || input.type === 'formula') && !input.content.trim()) {
    return 'Please add content or formula details.';
  }
  if (input.type === 'pdf' && !input.fileName.trim() && !input.url.trim()) {
    return 'Please select a PDF file or enter a PDF link.';
  }
  return null;
}

export function sanitizeTaskForSave(task: StudyTask): StudyTask {
  return {
    ...task,
    chapterName: sanitizeText(task.chapterName, 200),
    topicName: sanitizeText(task.topicName, 200),
    taskType: sanitizeText(task.taskType, 60) as StudyTask['taskType'],
    estimatedMinutes: clampInt(task.estimatedMinutes, 5, 720),
    actualMinutes: clampInt(task.actualMinutes, 0, 1440),
    deadline: sanitizeText(task.deadline, 20),
    originalDate: sanitizeText(task.originalDate, 20),
    notes: sanitizeText(task.notes, 1000),
    questionsSolved: clampInt(task.questionsSolved, 0, 5000),
  };
}

export function sanitizeSessionForSave(session: StudySession): StudySession {
  return {
    ...session,
    chapterName: sanitizeText(session.chapterName, 200),
    topicName: sanitizeText(session.topicName, 200),
    activity: sanitizeText(session.activity, 80),
    durationSeconds: clampInt(session.durationSeconds, 1, 86400),
    notes: sanitizeText(session.notes, 1000),
  };
}

export function sanitizeRevisionForSave(rev: RevisionItem): RevisionItem {
  return {
    ...rev,
    chapterName: sanitizeText(rev.chapterName, 200),
    topicName: sanitizeText(rev.topicName, 200),
    intervalDay: clampInt(rev.intervalDay, 1, 365),
    completedDate: sanitizeText(rev.completedDate, 20),
    recallRating: clampInt(rev.recallRating, 0, 5),
    notes: sanitizeText(rev.notes, 1000),
  };
}

export function sanitizeTestForSave(test: TestRecord): TestRecord {
  return {
    ...test,
    testName: sanitizeText(test.testName, 200),
    chapterName: sanitizeText(test.chapterName, 200),
    physicsMarks: clampNumber(test.physicsMarks, -180, 720),
    chemistryMarks: clampNumber(test.chemistryMarks, -180, 720),
    biologyMarks: clampNumber(test.biologyMarks, -360, 720),
    marksObtained: clampNumber(test.marksObtained, -360, 1000),
    maxMarks: clampNumber(test.maxMarks, 1, 1000),
    correctAnswers: clampInt(test.correctAnswers, 0, 500),
    incorrectAnswers: clampInt(test.incorrectAnswers, 0, 500),
    unattempted: clampInt(test.unattempted, 0, 500),
    timeTakenMinutes: clampInt(test.timeTakenMinutes, 0, 600),
    notes: sanitizeText(test.notes, 1000),
  };
}

export function sanitizeMistakeForSave(mistake: MistakeEntry): MistakeEntry {
  return {
    ...mistake,
    chapterName: sanitizeText(mistake.chapterName, 200),
    topicOrQuestion: sanitizeText(mistake.topicOrQuestion, 500),
    category: sanitizeText(mistake.category, 60) as MistakeEntry['category'],
    explanation: sanitizeText(mistake.explanation, 2000),
    correctConcept: sanitizeText(mistake.correctConcept, 2000),
  };
}

export function sanitizeResourceForSave(res: ResourceItem): ResourceItem {
  return {
    ...res,
    chapterName: sanitizeText(res.chapterName, 200),
    title: sanitizeText(res.title, 200),
    content: sanitizeText(res.content, 10000),
    url: sanitizeText(res.url, 1000),
    fileName: sanitizeText(res.fileName, 255),
  };
}
