import {
  MistakeEntry,
  PrepClassCategory,
  ResourceItem,
  RevisionItem,
  StudySession,
  StudyTask,
  TestRecord,
  ThemePreference,
  UserProfile,
} from '../types/neet';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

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

export function isValidEmail(email: string): boolean {
  const trimmed = (email ?? '').trim();
  return trimmed.length >= 3 && trimmed.length <= 200 && EMAIL_REGEX.test(trimmed);
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePhotoUrl(url: string): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('data:image/')) {
    return trimmed.length <= 2000;
  }
  return isSafeHttpUrl(trimmed);
}

export function validateSignUpInput(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmail(input.email)) {
    return 'Please enter a valid email address.';
  }
  if (input.password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    return 'Password must include at least one letter and one number.';
  }
  if (input.password !== input.confirmPassword) {
    return 'Passwords do not match. Please re-enter the same password.';
  }
  return null;
}

export function validateSignInInput(input: {
  email: string;
  password: string;
}): string | null {
  if (!isValidEmail(input.email)) {
    return 'Please enter a valid email address.';
  }
  if (!input.password) {
    return 'Please enter your password.';
  }
  return null;
}

export function validateStudentProfileInput(input: {
  fullName: string;
  displayName: string;
  email: string;
  age: string;
  phone: string;
  prepClass: PrepClassCategory;
  targetYear: number;
  prepStartDate: string;
  dailyStudyGoalHours: number;
  weeklyStudyGoalHours: number;
  preferredSessionMinutes: number;
  dailyAvailableHours: string;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return 'Full name is required (at least 2 characters).';
  }
  if (input.displayName.trim().length < 1) {
    return 'Display name is required.';
  }
  if (!isValidEmail(input.email)) {
    return 'Please enter a valid email address.';
  }
  if (input.age.trim()) {
    const parsedAge = Number(input.age);
    if (!Number.isFinite(parsedAge) || parsedAge < 12 || parsedAge > 40) {
      return 'Age must be between 12 and 40 (or leave blank).';
    }
  }
  if (input.phone.trim() && !PHONE_REGEX.test(input.phone.trim())) {
    return 'Please enter a valid phone number (or leave blank).';
  }
  if (!['Class 11', 'Class 12', 'Dropper'].includes(input.prepClass)) {
    return 'Please select your current preparation class.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.prepStartDate)) {
    return 'Please enter a valid preparation start date.';
  }
  if (!Number.isFinite(input.targetYear) || input.targetYear < 2025 || input.targetYear > 2035) {
    return 'Target NEET year must be between 2025 and 2035.';
  }
  if (!Number.isFinite(input.dailyStudyGoalHours) || input.dailyStudyGoalHours < 0.5 || input.dailyStudyGoalHours > 18) {
    return 'Daily study target must be between 0.5 and 18 hours.';
  }
  if (!Number.isFinite(input.weeklyStudyGoalHours) || input.weeklyStudyGoalHours < 1 || input.weeklyStudyGoalHours > 126) {
    return 'Weekly study target must be between 1 and 126 hours.';
  }
  if (!Number.isFinite(input.preferredSessionMinutes) || input.preferredSessionMinutes < 10 || input.preferredSessionMinutes > 240) {
    return 'Preferred session duration must be between 10 and 240 minutes.';
  }
  if (input.dailyAvailableHours.trim()) {
    const avail = Number(input.dailyAvailableHours);
    if (!Number.isFinite(avail) || avail < 0.5 || avail > 20) {
      return 'Daily available study time must be between 0.5 and 20 hours.';
    }
  }
  return null;
}

export function normalizeThemePreference(val: unknown): ThemePreference {
  if (val === 'dark' || val === 'light' || val === 'system') return val;
  return 'light';
}

export function sanitizeUserProfileForSave(profile: UserProfile): UserProfile {
  const fullName = sanitizeText(profile.fullName || profile.displayName, 120) || 'NEET Aspirant';
  const displayName = sanitizeText(profile.displayName || fullName, 100) || fullName.slice(0, 100);
  const prepClass: PrepClassCategory =
    profile.prepClass === 'Class 12' || profile.prepClass === 'Dropper'
      ? profile.prepClass
      : 'Class 11';

  const parsedAge =
    profile.age !== null && profile.age !== undefined && Number.isFinite(Number(profile.age))
      ? clampInt(Number(profile.age), 12, 40)
      : null;
  const parsedAvail =
    profile.dailyAvailableHours !== null &&
    profile.dailyAvailableHours !== undefined &&
    Number.isFinite(Number(profile.dailyAvailableHours))
      ? clampNumber(Number(profile.dailyAvailableHours), 0.5, 20)
      : null;

  const cleanPhoto = isSafePhotoUrl(profile.photoURL || '')
    ? sanitizeText(profile.photoURL || '', 2000)
    : '';

  return {
    ...profile,
    uid: sanitizeText(profile.uid, 128),
    fullName,
    displayName,
    email: sanitizeText(profile.email, 200),
    photoURL: cleanPhoto,
    age: parsedAge,
    phone: sanitizeText(profile.phone || '', 25),
    prepClass,
    prepStartDate: /^\d{4}-\d{2}-\d{2}$/.test(profile.prepStartDate)
      ? profile.prepStartDate
      : new Date().toISOString().slice(0, 10),
    targetYear: clampInt(profile.targetYear, 2024, 2035),
    dailyStudyGoalHours: clampNumber(profile.dailyStudyGoalHours, 0.5, 18),
    weeklyStudyGoalHours: clampNumber(profile.weeklyStudyGoalHours, 1, 126),
    preferredSessionMinutes: clampInt(profile.preferredSessionMinutes, 10, 240),
    dailyAvailableHours: parsedAvail,
    pomodoroFocusMinutes: clampInt(profile.pomodoroFocusMinutes, 10, 120),
    pomodoroShortBreakMinutes: clampInt(profile.pomodoroShortBreakMinutes, 1, 30),
    pomodoroLongBreakMinutes: clampInt(profile.pomodoroLongBreakMinutes, 5, 60),
    revisionIntervals: (profile.revisionIntervals?.length ? profile.revisionIntervals : [1, 3, 7, 14, 30])
      .slice(0, 10)
      .map((d) => clampInt(d, 1, 365)),
    theme: normalizeThemePreference(profile.theme),
    notificationsEnabled: Boolean(profile.notificationsEnabled),
    profileCompleted: Boolean(profile.profileCompleted),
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
  if (input.type === 'link') {
    if (!input.url.trim()) return 'Please provide a lecture or resource URL.';
    if (!isSafeHttpUrl(input.url)) return 'URL must start with https:// or http://';
  }
  if (input.url.trim() && !isSafeHttpUrl(input.url)) {
    return 'URL must start with https:// or http://';
  }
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
  const safeUrl = res.url && isSafeHttpUrl(res.url) ? sanitizeText(res.url, 1000) : '';
  return {
    ...res,
    chapterName: sanitizeText(res.chapterName, 200),
    title: sanitizeText(res.title, 200),
    content: sanitizeText(res.content, 10000),
    url: safeUrl,
    fileName: sanitizeText(res.fileName, 255),
  };
}

export function validateFlashcardInput(input: {
  chapterId: string;
  question: string;
  answer: string;
}): string | null {
  if (!input.chapterId) return 'Please select a chapter for this flashcard.';
  if (input.question.trim().length < 3) return 'Please enter a flashcard question or prompt (at least 3 characters).';
  if (input.answer.trim().length < 1) return 'Please enter the answer side for this flashcard.';
  return null;
}

export function validateBookmarkInput(input: {
  chapterId: string;
  questionText: string;
}): string | null {
  if (!input.chapterId) return 'Please select a chapter for this bookmark.';
  if (input.questionText.trim().length < 3) return 'Please enter the bookmarked question text.';
  return null;
}

export interface BackupValidationPreview {
  exportedAt: string;
  appLabel: string;
  chaptersCount: number;
  tasksCount: number;
  sessionsCount: number;
  revisionsCount: number;
  testsCount: number;
  mistakesCount: number;
  resourcesCount: number;
  flashcardsCount: number;
  bookmarksCount: number;
  examAttemptsCount: number;
}

export function validateBackupPayload(jsonStr: string): BackupValidationPreview {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup JSON must be a structured object.');
  }

  const data = (parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed) as Record<
    string,
    unknown
  >;
  const profile = data.profile as Record<string, unknown> | undefined;
  const chapters = data.chapters;

  if (!profile || typeof profile !== 'object' || !Array.isArray(chapters)) {
    throw new Error('Invalid NEET TRACKER backup: missing student profile or syllabus chapters.');
  }
  if (chapters.length === 0) {
    throw new Error('Invalid NEET TRACKER backup: syllabus chapter list cannot be empty.');
  }

  const extras = (parsed.extras && typeof parsed.extras === 'object'
    ? parsed.extras
    : {}) as Record<string, unknown>;

  const arrLen = (v: unknown) => (Array.isArray(v) ? v.length : 0);

  return {
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : 'Unknown date',
    appLabel: typeof parsed.app === 'string' ? parsed.app : 'NEET TRACKER',
    chaptersCount: chapters.length,
    tasksCount: arrLen(data.tasks),
    sessionsCount: arrLen(data.sessions),
    revisionsCount: arrLen(data.revisions),
    testsCount: arrLen(data.tests),
    mistakesCount: arrLen(data.mistakes),
    resourcesCount: arrLen(data.resources),
    flashcardsCount: arrLen(extras.flashcards),
    bookmarksCount: arrLen(extras.bookmarks),
    examAttemptsCount: arrLen(extras.examAttempts),
  };
}
