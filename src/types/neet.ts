export type ClassLevel = '11' | '12';
export type SubjectName = 'Physics' | 'Chemistry' | 'Botany' | 'Zoology';
export type ChapterDifficulty = 'Easy' | 'Moderate' | 'Hard';
export type ChapterStatus = 'Not Started' | 'In Progress' | 'Completed';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TimerMode = 'stopwatch' | 'countdown' | 'pomodoro';
export type PrepClassCategory = 'Class 11' | 'Class 12' | 'Dropper';
export type ThemePreference = 'light' | 'dark' | 'system';

export type TaskType =
  | 'Watch lecture'
  | 'Study theory'
  | 'Read NCERT'
  | 'Prepare notes'
  | 'Solve questions'
  | 'Complete DPP'
  | 'Solve PYQs'
  | 'Revise chapter'
  | 'Give chapter test'
  | 'Analyse mistakes';

export type MistakeCategory =
  | 'Conceptual mistake'
  | 'Calculation mistake'
  | 'Forgotten formula'
  | 'Forgotten NCERT fact'
  | 'Misread question'
  | 'Guesswork'
  | 'Silly mistake';

export type MistakeStatus = 'Needs Revision' | 'Reattempted' | 'Resolved';

export interface ChapterTopic {
  id: string;
  name: string;
  completed: boolean;
}

export interface ChapterChecklist {
  // THEORY
  theoryCompleted: boolean;
  lectureWatched: boolean;
  notesPrepared: boolean;
  ncertRead: boolean;
  // QUESTION PRACTICE
  basicQuestions: boolean;
  moduleQuestions: boolean;
  ncertQuestions: boolean;
  dppQuestions: boolean;
  pyqQuestions: boolean;
  additionalPractice: boolean;
  // REVISION
  revision1: boolean;
  revision2: boolean;
  revision3: boolean;
  finalRevision: boolean;
}

export interface ChapterRecord {
  id: string;
  userId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  name: string;
  order: number;
  estimatedHours: number;
  difficulty: ChapterDifficulty;
  status: ChapterStatus;
  studyMinutes: number;
  questionsSolved: number;
  lastStudiedDate: string; // YYYY-MM-DD or ''
  nextRevisionDate: string; // YYYY-MM-DD or ''
  topics: ChapterTopic[];
  checklist: ChapterChecklist;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyTask {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  topicName: string;
  taskType: TaskType;
  estimatedMinutes: number;
  actualMinutes: number;
  priority: TaskPriority;
  deadline: string; // YYYY-MM-DD or HH:mm or ''
  completed: boolean;
  isBacklog: boolean;
  originalDate: string; // YYYY-MM-DD or ''
  notes: string;
  questionsSolved: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // ISO timestamp
  endTime: string; // ISO timestamp
  durationSeconds: number;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  topicName: string;
  activity: TaskType | string;
  mode: TimerMode;
  notes: string;
  createdAt?: unknown;
}

export interface RevisionItem {
  id: string;
  userId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  topicName: string;
  scheduledDate: string; // YYYY-MM-DD
  intervalDay: number;
  status: 'pending' | 'completed';
  completedDate: string; // YYYY-MM-DD or ''
  recallRating: number; // 0 = not rated, 1-5 rating
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestRecord {
  id: string;
  userId: string;
  testCategory: 'chapter' | 'mock';
  testName: string;
  date: string; // YYYY-MM-DD
  classLevel: ClassLevel | 'All';
  subject: SubjectName | 'Full Syllabus';
  chapterId: string; // '' for mock tests
  chapterName: string; // '' for mock tests
  physicsMarks: number;
  chemistryMarks: number;
  biologyMarks: number;
  marksObtained: number;
  maxMarks: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
  timeTakenMinutes: number;
  notes: string;
  createdAt?: unknown;
}

export interface MistakeEntry {
  id: string;
  userId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  topicOrQuestion: string;
  category: MistakeCategory;
  explanation: string;
  correctConcept: string;
  dateRecorded: string; // YYYY-MM-DD
  status: MistakeStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ResourceType = 'note' | 'formula' | 'link' | 'pdf';

export interface ResourceItem {
  id: string;
  userId: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  type: ResourceType;
  title: string;
  content: string;
  url: string;
  fileName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationPreferences {
  dailyGoal: boolean;
  revisions: boolean;
  pendingTasks: boolean;
  upcomingTests: boolean;
  unfinishedPlans: boolean;
  browserPushEnabled: boolean;
  focusTimerAlerts: boolean;
  dailyReminderTime: string; // HH:MM
}

export interface UserProfile {
  uid: string;
  fullName: string;
  displayName: string;
  email: string;
  photoURL: string;
  age: number | null;
  phone: string;
  prepClass: PrepClassCategory;
  prepStartDate: string; // YYYY-MM-DD
  targetYear: number;
  dailyStudyGoalHours: number;
  weeklyStudyGoalHours: number;
  preferredSessionMinutes: number;
  dailyAvailableHours: number | null;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  revisionIntervals: number[];
  theme: ThemePreference;
  notificationsEnabled: boolean;
  profileCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FeasibilityVerdict = 'Realistic Plan' | 'Challenging Plan' | 'Overloaded Plan';

export interface FeasibilityResult {
  verdict: FeasibilityVerdict;
  plannedMinutes: number;
  effectiveRequiredMinutes: number;
  availableMinutes: number;
  breakMinutes: number;
  utilizationRatio: number;
  summary: string;
  deferSuggestions: StudyTask[];
}

export interface ChapterReadinessBreakdown {
  total: number;
  theoryScore: number; // out of 25
  practiceScore: number; // out of 25
  revisionScore: number; // out of 20
  testScore: number; // out of 30
  hasTests: boolean;
}

export interface SmartRecommendation {
  id: string;
  priority: 'high' | 'medium' | 'low';
  category: 'revision' | 'practice' | 'mistakes' | 'workload' | 'testing' | 'balance';
  title: string;
  detail: string;
  actionLabel: string;
  targetPage: 'syllabus' | 'my-day' | 'focus' | 'tests' | 'mistakes' | 'revision';
  chapterId?: string;
}

export type BroadSubject = 'Physics' | 'Chemistry' | 'Biology';

export interface DailyMcqLog {
  id: string;
  date: string; // YYYY-MM-DD
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  attempted: number;
  correct: number;
  incorrect: number;
  notes: string;
  createdAt: string;
}

export interface DailySubjectTargetItem {
  targetMinutes: number;
  targetMcqs: number;
}

export type DailySubjectTargets = Record<BroadSubject, DailySubjectTargetItem>;

export interface WeeklyReportSummary {
  weekStudyHours: number;
  prevWeekStudyHours: number;
  studyHoursDelta: number;
  chaptersCompletedThisWeek: number;
  chaptersProgressedThisWeek: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  mcqAccuracyPct: number;
  tasksCompleted: number;
  revisionsCompleted: number;
}

export interface PreparationIntelligenceSummary {
  subjectsNeedingAttention: Array<{
    subject: BroadSubject;
    completionPct: number;
    studySharePct: number;
    reason: string;
  }>;
  chaptersPendingRevision: Array<{
    chapterId: string;
    chapterName: string;
    subject: SubjectName;
    reason: string;
  }>;
  weakChaptersByAccuracy: Array<{
    chapterId: string;
    chapterName: string;
    subject: SubjectName;
    accuracyPct: number;
    scorePct: number;
  }>;
  consistency30dPct: number;
  activeDaysLast30: number;
  performanceDeltaPct: number | null;
  performanceTrendLabel: string;
}

export type FlashcardStatus = 'unseen' | 'known' | 'difficult';

export interface FlashcardItem {
  id: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  question: string;
  answer: string;
  status: FlashcardStatus;
  reviewCount: number;
  knownCount: number;
  isStarter?: boolean;
  lastReviewedAt: string;
  createdAt: string;
}

export type BookmarkSource = 'Mistake' | 'Exam Practice' | 'Self Study';

export interface QuestionBookmark {
  id: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  questionText: string;
  answerOrSolution: string;
  source: BookmarkSource;
  note: string;
  createdAt: string;
}

export interface ExamQuestionItem {
  id: string;
  classLevel: ClassLevel;
  subject: SubjectName;
  chapterId: string;
  chapterName: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export type ExamSimMode = 'quick15' | 'subject45' | 'full_mock';

export interface ExamAttemptSubjectStats {
  correct: number;
  incorrect: number;
  unattempted: number;
  score: number;
  maxMarks: number;
}

export interface ExamAttempt {
  id: string;
  title: string;
  date: string;
  mode: ExamSimMode;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxMarks: number;
  accuracyPct: number;
  timeTakenSeconds: number;
  avgSecondsPerQuestion: number;
  subjectBreakdown: Record<BroadSubject, ExamAttemptSubjectStats>;
}

export type DashboardWidgetId =
  | 'countdown'
  | 'kpis'
  | 'classCards'
  | 'subjectTargets'
  | 'weeklyProgress'
  | 'chapterOverview'
  | 'revisionsAndTests';

export interface DashboardWidgetPref {
  id: DashboardWidgetId;
  label: string;
  visible: boolean;
}

export type OfflineSyncCollection =
  | 'chapters'
  | 'tasks'
  | 'sessions'
  | 'revisions'
  | 'tests'
  | 'mistakes'
  | 'resources';

export interface OfflineQueueItem {
  opKey: string;
  collectionName: OfflineSyncCollection;
  docId: string;
  action: 'set' | 'update' | 'delete';
  data?: Record<string, unknown>;
  queuedAt: string;
}

export interface AchievementMilestone {
  id: string;
  category: 'Chapters' | 'Streak' | 'Mock Tests' | 'Revision & Flashcards';
  title: string;
  description: string;
  current: number;
  target: number;
  progressPct: number;
  unlocked: boolean;
}

export type NavPage =
  | 'home'
  | 'syllabus'
  | 'my-day'
  | 'focus'
  | 'progress'
  | 'planner'
  | 'tests'
  | 'mistakes'
  | 'revision'
  | 'flashcards'
  | 'bookmarks'
  | 'exam-sim'
  | 'resources'
  | 'settings'
  | 'profile'
  | 'privacy'
  | 'help';
