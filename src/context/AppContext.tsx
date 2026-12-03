import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  db,
  googleProvider,
  handleFirestoreError,
  mapFirebaseAuthError,
  OperationType,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  updateFirebaseAuthProfile,
  uploadProfilePicture,
} from '../firebase';
import { buildDemoWorkspace, WorkspaceSnapshot } from '../data/demoWorkspace';
import { buildInitialChaptersForUser, EMPTY_CHECKLIST } from '../data/neetSyllabus';
import {
  ChapterChecklist,
  ChapterDifficulty,
  ChapterRecord,
  ChapterStatus,
  ClassLevel,
  DailyMcqLog,
  DailySubjectTargets,
  MistakeEntry,
  MistakeStatus,
  NotificationPreferences,
  ResourceItem,
  RevisionItem,
  StudySession,
  StudyTask,
  SubjectName,
  TestRecord,
  ThemePreference,
  UserProfile,
} from '../types/neet';
import {
  buildRevisionScheduleItems,
  calculateChapterCompletion,
  getDefaultNeetExamDate,
  toLocalDateStr,
} from '../utils/calculations';
import {
  sanitizeMistakeForSave,
  sanitizeResourceForSave,
  sanitizeRevisionForSave,
  sanitizeSessionForSave,
  sanitizeTaskForSave,
  sanitizeTestForSave,
  sanitizeUserProfileForSave,
} from '../utils/validation';

import {
  BrowserNotificationPermission,
  buildDueNotificationPayloads,
  dispatchBrowserNotification,
  getBrowserNotificationPermission,
  normalizeNotificationPreferences,
  registerNotificationServiceWorker,
  requestBrowserNotificationPermission,
  shouldTriggerDailyReminderNow,
} from '../utils/notifications';

export type WorkspaceMode = 'unselected' | 'firebase' | 'local' | 'demo';

const LOCAL_STORAGE_KEY = 'neet_compass_local_workspace_v1';
const DEMO_STORAGE_KEY = 'neet_compass_demo_workspace_v1';
const MODE_STORAGE_KEY = 'neet_compass_mode_v1';
const NOTIF_PREFS_KEY = 'neet_compass_notif_prefs_v1';
const LAST_PUSH_DATE_KEY = 'neet_compass_last_push_date_v1';
const THEME_STORAGE_KEY = 'neet_compass_theme_v1';
const EXTRAS_STORAGE_PREFIX = 'zoon_workspace_extras_v1_';

interface WorkspaceExtras {
  neetExamDate?: string;
  mcqLogs: DailyMcqLog[];
  subjectTargets: DailySubjectTargets;
  focusBreakDate: string;
  focusBreakSecondsToday: number;
}

const DEFAULT_SUBJECT_TARGETS: DailySubjectTargets = {
  Physics: { targetMinutes: 120, targetMcqs: 30 },
  Chemistry: { targetMinutes: 120, targetMcqs: 30 },
  Biology: { targetMinutes: 180, targetMcqs: 60 },
};

function readWorkspaceExtras(scopeKey: string): WorkspaceExtras {
  const today = toLocalDateStr();
  try {
    const raw = localStorage.getItem(`${EXTRAS_STORAGE_PREFIX}${scopeKey}`);
    if (!raw) {
      return {
        mcqLogs: [],
        subjectTargets: { ...DEFAULT_SUBJECT_TARGETS },
        focusBreakDate: today,
        focusBreakSecondsToday: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceExtras>;
    const sameDay = parsed.focusBreakDate === today;
    return {
      neetExamDate:
        typeof parsed.neetExamDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.neetExamDate)
          ? parsed.neetExamDate
          : undefined,
      mcqLogs: Array.isArray(parsed.mcqLogs) ? parsed.mcqLogs : [],
      subjectTargets: {
        Physics: {
          targetMinutes: Math.max(10, Number(parsed.subjectTargets?.Physics?.targetMinutes) || 120),
          targetMcqs: Math.max(0, Number(parsed.subjectTargets?.Physics?.targetMcqs) || 30),
        },
        Chemistry: {
          targetMinutes: Math.max(10, Number(parsed.subjectTargets?.Chemistry?.targetMinutes) || 120),
          targetMcqs: Math.max(0, Number(parsed.subjectTargets?.Chemistry?.targetMcqs) || 30),
        },
        Biology: {
          targetMinutes: Math.max(10, Number(parsed.subjectTargets?.Biology?.targetMinutes) || 180),
          targetMcqs: Math.max(0, Number(parsed.subjectTargets?.Biology?.targetMcqs) || 60),
        },
      },
      focusBreakDate: today,
      focusBreakSecondsToday: sameDay ? Math.max(0, Number(parsed.focusBreakSecondsToday) || 0) : 0,
    };
  } catch {
    return {
      mcqLogs: [],
      subjectTargets: { ...DEFAULT_SUBJECT_TARGETS },
      focusBreakDate: today,
      focusBreakSecondsToday: 0,
    };
  }
}

function buildCleanLocalWorkspace(): WorkspaceSnapshot {
  const uid = 'local-student';
  const today = toLocalDateStr();
  const savedTheme = (localStorage.getItem(THEME_STORAGE_KEY) as ThemePreference | null) || 'light';
  return {
    profile: {
      uid,
      fullName: 'NEET Aspirant',
      displayName: 'NEET Aspirant',
      email: 'local@neetcompass.app',
      photoURL: '',
      age: null,
      phone: '',
      prepClass: 'Class 11',
      prepStartDate: today,
      targetYear: 2027,
      dailyStudyGoalHours: 8,
      weeklyStudyGoalHours: 52,
      preferredSessionMinutes: 50,
      dailyAvailableHours: 9,
      pomodoroFocusMinutes: 50,
      pomodoroShortBreakMinutes: 10,
      pomodoroLongBreakMinutes: 25,
      revisionIntervals: [1, 3, 7, 14, 30],
      theme: savedTheme === 'dark' || savedTheme === 'system' ? savedTheme : 'light',
      notificationsEnabled: true,
      profileCompleted: true,
    },
    chapters: buildInitialChaptersForUser(uid),
    tasks: [],
    sessions: [],
    revisions: [],
    tests: [],
    mistakes: [],
    resources: [],
  };
}

function readStoredSnapshot(key: string, fallback: () => WorkspaceSnapshot): WorkspaceSnapshot {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as WorkspaceSnapshot;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.chapters)) return fallback();
    return {
      profile: sanitizeUserProfileForSave(parsed.profile),
      chapters: parsed.chapters || [],
      tasks: parsed.tasks || [],
      sessions: parsed.sessions || [],
      revisions: parsed.revisions || [],
      tests: parsed.tests || [],
      mistakes: parsed.mistakes || [],
      resources: parsed.resources || [],
    };
  } catch {
    return fallback();
  }
}

interface AppContextValue {
  mode: WorkspaceMode;
  firebaseUser: User | null;
  loading: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  isOnline: boolean;
  needsProfileSetup: boolean;
  resolvedTheme: 'light' | 'dark';
  profile: UserProfile;
  chapters: ChapterRecord[];
  tasks: StudyTask[];
  sessions: StudySession[];
  revisions: RevisionItem[];
  tests: TestRecord[];
  mistakes: MistakeEntry[];
  resources: ResourceItem[];
  notifPrefs: NotificationPreferences;
  setNotifPrefs: (prefs: NotificationPreferences) => void;
  notificationPermission: BrowserNotificationPermission;
  swReady: boolean;
  enableBrowserPushNotifications: () => Promise<BrowserNotificationPermission>;
  sendTestPushNotification: () => Promise<boolean>;

  // Auth & mode switching
  signUpWithEmail: (input: { fullName: string; email: string; password: string }) => Promise<void>;
  signInWithEmail: (input: { email: string; password: string; remember: boolean }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  enterLocalWorkspace: () => void;
  enterDemoWorkspace: () => void;
  resetDemoWorkspace: () => void;
  signOutWorkspace: () => Promise<void>;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  toggleTheme: () => Promise<void>;

  // Syllabus & Chapters
  updateChapterChecklist: (chapterId: string, key: keyof ChapterChecklist, val: boolean) => Promise<void>;
  toggleChapterTopic: (chapterId: string, topicId: string) => Promise<void>;
  addChapterTopic: (chapterId: string, topicName: string) => Promise<void>;
  renameChapterTopic: (chapterId: string, topicId: string, newName: string) => Promise<void>;
  deleteChapterTopic: (chapterId: string, topicId: string) => Promise<void>;
  updateChapterStatus: (chapterId: string, status: ChapterStatus) => Promise<void>;
  updateChapterMeta: (
    chapterId: string,
    patch: { name?: string; estimatedHours?: number; difficulty?: ChapterDifficulty }
  ) => Promise<void>;
  addCustomChapter: (input: {
    classLevel: ClassLevel;
    subject: SubjectName;
    name: string;
    estimatedHours: number;
    difficulty: ChapterDifficulty;
    topics: string[];
  }) => Promise<void>;
  restoreDeletedChapter: (chapterId: string) => Promise<void>;
  deleteChapter: (chapterId: string) => Promise<void>;

  // Tasks & Backlog
  addTask: (task: Omit<StudyTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  toggleTaskCompletion: (taskId: string, actualMinutes?: number, questionsSolved?: number) => Promise<void>;
  updateTask: (taskId: string, patch: Partial<StudyTask>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  rescheduleTask: (taskId: string, newDate: string) => Promise<void>;
  moveOverdueTasksToBacklog: () => Promise<number>;

  // Sessions (Focus Timer)
  logStudySession: (
    session: Omit<StudySession, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;

  // Revisions
  scheduleRevisionsForChapter: (chapterId: string, topicName: string, baseDate?: string) => Promise<void>;
  completeRevision: (revisionId: string, recallRating: number, notes?: string) => Promise<void>;
  rescheduleRevision: (revisionId: string, newDate: string) => Promise<void>;
  deleteRevision: (revisionId: string) => Promise<void>;

  // Tests
  addTestRecord: (test: Omit<TestRecord, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  deleteTestRecord: (testId: string) => Promise<void>;

  // Mistakes
  addMistake: (mistake: Omit<MistakeEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateMistakeStatus: (mistakeId: string, status: MistakeStatus) => Promise<void>;
  deleteMistake: (mistakeId: string) => Promise<void>;

  // Resources
  addResource: (resource: Omit<ResourceItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteResource: (resourceId: string) => Promise<void>;

  // Daily MCQ Tracker, Subject Targets, Countdown & Focus Breaks
  neetExamDate: string;
  setNeetExamDate: (dateStr: string) => void;
  mcqLogs: DailyMcqLog[];
  addMcqLog: (input: Omit<DailyMcqLog, 'id' | 'incorrect' | 'createdAt'>) => Promise<void>;
  deleteMcqLog: (id: string) => void;
  subjectTargets: DailySubjectTargets;
  updateSubjectTargets: (targets: DailySubjectTargets) => void;
  focusBreakSecondsToday: number;
  addFocusBreakSeconds: (seconds: number) => void;

  // Backup / Restore
  exportBackupJson: () => string;
  importBackupJson: (jsonStr: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<WorkspaceMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'local';
    }
    const saved = localStorage.getItem(MODE_STORAGE_KEY) as WorkspaceMode | null;
    if (saved === 'local' || saved === 'demo') return saved;
    return 'unselected';
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);

  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() => {
    if (mode === 'demo') return readStoredSnapshot(DEMO_STORAGE_KEY, buildDemoWorkspace);
    return readStoredSnapshot(LOCAL_STORAGE_KEY, buildCleanLocalWorkspace);
  });

  const extrasScopeKey =
    mode === 'firebase' && firebaseUser ? `fb_${firebaseUser.uid}` : `${mode}_${workspace.profile.uid}`;
  const [extras, setExtras] = useState<WorkspaceExtras>(() => readWorkspaceExtras(extrasScopeKey));

  useEffect(() => {
    setExtras(readWorkspaceExtras(extrasScopeKey));
  }, [extrasScopeKey]);

  useEffect(() => {
    if (mode === 'unselected') return;
    localStorage.setItem(`${EXTRAS_STORAGE_PREFIX}${extrasScopeKey}`, JSON.stringify(extras));
  }, [mode, extrasScopeKey, extras]);

  const [notifPrefs, setNotifPrefsState] = useState<NotificationPreferences>(() => {
    try {
      const raw = localStorage.getItem(NOTIF_PREFS_KEY);
      if (raw) return normalizeNotificationPreferences(JSON.parse(raw));
    } catch {
      // ignore
    }
    return normalizeNotificationPreferences(null);
  });

  const [notificationPermission, setNotificationPermission] = useState<BrowserNotificationPermission>(
    () => getBrowserNotificationPermission()
  );
  const [swReady, setSwReady] = useState<boolean>(false);

  const setNotifPrefs = useCallback((prefs: NotificationPreferences) => {
    const clean = normalizeNotificationPreferences(prefs);
    setNotifPrefsState(clean);
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(clean));
  }, []);

  useEffect(() => {
    let active = true;
    const baseUrl = import.meta.env.BASE_URL || '/';
    void registerNotificationServiceWorker(baseUrl).then((reg) => {
      if (active && reg) {
        setSwReady(true);
      }
    });
    const syncPerm = () => {
      if (active) setNotificationPermission(getBrowserNotificationPermission());
    };
    window.addEventListener('focus', syncPerm);
    document.addEventListener('visibilitychange', syncPerm);
    return () => {
      active = false;
      window.removeEventListener('focus', syncPerm);
      document.removeEventListener('visibilitychange', syncPerm);
    };
  }, []);

  // Track OS color scheme for 'system' theme mode
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    workspace.profile.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : workspace.profile.theme === 'dark'
        ? 'dark'
        : 'light';

  // Network connectivity listener
  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, workspace.profile.theme || 'light');
  }, [resolvedTheme, workspace.profile.theme]);

  // Persist local/demo workspace to localStorage whenever changed
  useEffect(() => {
    if (mode === 'local') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(workspace));
    } else if (mode === 'demo') {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(workspace));
    }
  }, [mode, workspace]);

  // Automatic backlog rollover for past unfinished tasks (local, demo, and firebase)
  const rolloverBusyRef = useRef(false);
  useEffect(() => {
    if (mode === 'unselected' || loading) return;
    const todayStr = toLocalDateStr();
    const unmarked = workspace.tasks.filter(
      (t) => !t.completed && !t.isBacklog && t.date < todayStr
    );
    if (unmarked.length === 0) return;

    if (mode === 'local' || mode === 'demo') {
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          !t.completed && !t.isBacklog && t.date < todayStr
            ? { ...t, isBacklog: true, originalDate: t.originalDate || t.date }
            : t
        ),
      }));
    } else if (mode === 'firebase' && firebaseUser && !rolloverBusyRef.current) {
      rolloverBusyRef.current = true;
      void (async () => {
        try {
          for (const t of unmarked) {
            await updateDoc(doc(db, 'users', firebaseUser.uid, 'tasks', t.id), {
              isBacklog: true,
              originalDate: t.originalDate || t.date,
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // silently ignore if offline; next online sync will update
        } finally {
          rolloverBusyRef.current = false;
        }
      })();
    }
  }, [mode, loading, workspace.tasks, firebaseUser]);

  const pendingSignupNameRef = useRef<string | null>(null);
  const profileNeedsSchemaSyncRef = useRef<boolean>(false);

  // Firebase Auth listener + Firestore User Bootstrap & Realtime Subscriptions
  useEffect(() => {
    let unsubs: Array<() => void> = [];
    const clearSubs = () => {
      unsubs.forEach((u) => u());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      clearSubs();
      setFirebaseUser(user);

      if (!user) {
        setLoading(false);
        return;
      }

      setMode('firebase');
      localStorage.setItem(MODE_STORAGE_KEY, 'firebase');
      setLoading(true);
      setSyncError(null);

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const today = toLocalDateStr();
          const savedTheme =
            (localStorage.getItem(THEME_STORAGE_KEY) as ThemePreference | null) || 'light';
          const initialName =
            pendingSignupNameRef.current || user.displayName || 'NEET Aspirant';
          pendingSignupNameRef.current = null;
          const newProfile = sanitizeUserProfileForSave({
            uid: user.uid,
            fullName: initialName,
            displayName: initialName,
            email: user.email || 'student@neetcompass.app',
            photoURL: user.photoURL || '',
            age: null,
            phone: '',
            prepClass: 'Class 11',
            prepStartDate: today,
            targetYear: 2027,
            dailyStudyGoalHours: 8,
            weeklyStudyGoalHours: 52,
            preferredSessionMinutes: 50,
            dailyAvailableHours: 9,
            pomodoroFocusMinutes: 50,
            pomodoroShortBreakMinutes: 10,
            pomodoroLongBreakMinutes: 25,
            revisionIntervals: [1, 3, 7, 14, 30],
            theme: savedTheme,
            notificationsEnabled: true,
            profileCompleted: false,
          });

          try {
            await setDoc(userRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setWorkspace((prev) => ({ ...prev, profile: newProfile }));

            // Seed official NEET-UG syllabus in chunks after user doc exists
            const initialChapters = buildInitialChaptersForUser(user.uid);
            for (let i = 0; i < initialChapters.length; i += 40) {
              const batch = writeBatch(db);
              const slice = initialChapters.slice(i, i + 40);
              for (const ch of slice) {
                const chRef = doc(db, 'users', user.uid, 'chapters', ch.id);
                batch.set(chRef, {
                  ...ch,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              await batch.commit();
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          }
        } else {
          const rawData = snap.data() as Record<string, unknown>;
          const requiredMutable = [
            'fullName',
            'displayName',
            'photoURL',
            'age',
            'phone',
            'prepClass',
            'prepStartDate',
            'targetYear',
            'dailyStudyGoalHours',
            'weeklyStudyGoalHours',
            'preferredSessionMinutes',
            'dailyAvailableHours',
            'pomodoroFocusMinutes',
            'pomodoroShortBreakMinutes',
            'pomodoroLongBreakMinutes',
            'revisionIntervals',
            'theme',
            'notificationsEnabled',
            'profileCompleted',
          ];
          profileNeedsSchemaSyncRef.current = requiredMutable.some((k) => !(k in rawData));
          setWorkspace((prev) => ({
            ...prev,
            profile: sanitizeUserProfileForSave(snap.data() as UserProfile),
          }));
        }

        // Subscribe to user profile and subcollections
        unsubs.push(
          onSnapshot(
            userRef,
            (docSnap) => {
              if (docSnap.exists()) {
                setWorkspace((prev) => ({
                  ...prev,
                  profile: sanitizeUserProfileForSave(docSnap.data() as UserProfile),
                }));
              }
            },
            (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
          )
        );

        const subscribeCol = <T,>(
          subName: keyof Omit<WorkspaceSnapshot, 'profile'>,
          mapper?: (docs: T[]) => T[]
        ) => {
          const colPath = `users/${user.uid}/${subName}`;
          const colQuery = query(collection(db, colPath), where('userId', '==', user.uid));
          const unsub = onSnapshot(
            colQuery,
            (colSnap) => {
              const items = colSnap.docs.map((d) => d.data() as T);
              setWorkspace((prev) => ({
                ...prev,
                [subName]: mapper ? mapper(items) : items,
              }));
            },
            (err) => handleFirestoreError(err, OperationType.LIST, colPath)
          );
          unsubs.push(unsub);
        };

        subscribeCol<ChapterRecord>('chapters', (items) =>
          items.sort((a, b) => a.order - b.order)
        );
        subscribeCol<StudyTask>('tasks');
        subscribeCol<StudySession>('sessions');
        subscribeCol<RevisionItem>('revisions');
        subscribeCol<TestRecord>('tests');
        subscribeCol<MistakeEntry>('mistakes');
        subscribeCol<ResourceItem>('resources');

        setLoading(false);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to connect to cloud workspace.');
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      clearSubs();
    };
  }, []);

  const clearSyncError = useCallback(() => setSyncError(null), []);

  const signUpWithEmail = useCallback(
    async ({ fullName, email, password }: { fullName: string; email: string; password: string }) => {
      setSyncError(null);
      try {
        await setPersistence(auth, browserLocalPersistence);
        pendingSignupNameRef.current = fullName.trim();
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateFirebaseAuthProfile(cred.user, { displayName: fullName.trim() }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
      } catch (err) {
        pendingSignupNameRef.current = null;
        const msg = mapFirebaseAuthError(err);
        setSyncError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async ({ email, password, remember }: { email: string; password: string; remember: boolean }) => {
      setSyncError(null);
      try {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (err) {
        const msg = mapFirebaseAuthError(err);
        setSyncError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setSyncError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setSyncError(msg);
      throw new Error(msg);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, [firebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await setPersistence(auth, browserLocalPersistence);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setSyncError(msg);
      throw new Error(msg);
    }
  }, []);

  const enterLocalWorkspace = useCallback(() => {
    setMode('local');
    localStorage.setItem(MODE_STORAGE_KEY, 'local');
    setWorkspace(readStoredSnapshot(LOCAL_STORAGE_KEY, buildCleanLocalWorkspace));
    setSyncError(null);
  }, []);

  const enterDemoWorkspace = useCallback(() => {
    setMode('demo');
    localStorage.setItem(MODE_STORAGE_KEY, 'demo');
    setWorkspace(readStoredSnapshot(DEMO_STORAGE_KEY, buildDemoWorkspace));
    setSyncError(null);
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    const fresh = buildDemoWorkspace();
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    if (mode === 'demo') setWorkspace(fresh);
  }, [mode]);

  const signOutWorkspace = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setMode('unselected');
    localStorage.removeItem(MODE_STORAGE_KEY);
    setWorkspace(readStoredSnapshot(LOCAL_STORAGE_KEY, buildCleanLocalWorkspace));
  }, [firebaseUser]);

  const isFirebase = mode === 'firebase' && Boolean(firebaseUser);
  const currentUid = isFirebase ? firebaseUser!.uid : workspace.profile.uid;
  const needsProfileSetup = isFirebase && !loading && !workspace.profile.profileCompleted;

  const uploadAvatar = useCallback(
    async (file: File): Promise<string> => {
      if (isFirebase) {
        const url = await uploadProfilePicture(currentUid, file);
        if (firebaseUser) {
          await updateFirebaseAuthProfile(firebaseUser, { photoURL: url }).catch(() => {});
        }
        return url;
      }
      // Offline/local fallback: resize to compact JPEG thumbnail under 1800 chars if possible
      if (!file.type.startsWith('image/')) {
        throw new Error('Please choose a valid image file.');
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 48;
            canvas.height = 48;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Could not process image.'));
            ctx.drawImage(img, 0, 0, 48, 48);
            resolve(canvas.toDataURL('image/jpeg', 0.6));
          };
          img.onerror = () => reject(new Error('Invalid image file.'));
          img.src = String(reader.result);
        };
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      return dataUrl;
    },
    [isFirebase, currentUid, firebaseUser]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const merged = sanitizeUserProfileForSave({ ...workspace.profile, ...patch });
      setWorkspace((prev) => ({ ...prev, profile: merged }));
      if (isFirebase) {
        const path = `users/${currentUid}`;
        try {
          const updateFields: Record<string, unknown> = { updatedAt: serverTimestamp() };
          const allowed = [
            'fullName',
            'displayName',
            'photoURL',
            'age',
            'phone',
            'prepClass',
            'prepStartDate',
            'targetYear',
            'dailyStudyGoalHours',
            'weeklyStudyGoalHours',
            'preferredSessionMinutes',
            'dailyAvailableHours',
            'pomodoroFocusMinutes',
            'pomodoroShortBreakMinutes',
            'pomodoroLongBreakMinutes',
            'revisionIntervals',
            'theme',
            'notificationsEnabled',
            'profileCompleted',
          ] as const;
          for (const key of allowed) {
            if (key in patch || profileNeedsSchemaSyncRef.current) {
              updateFields[key] = merged[key];
            }
          }
          await updateDoc(doc(db, path), updateFields);
          profileNeedsSchemaSyncRef.current = false;
          if (firebaseUser && (patch.displayName || patch.photoURL)) {
            await updateFirebaseAuthProfile(firebaseUser, {
              displayName: merged.displayName,
              photoURL: merged.photoURL || null,
            }).catch(() => {});
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.profile, isFirebase, currentUid, firebaseUser]
  );

  const setThemePreference = useCallback(
    async (theme: ThemePreference) => {
      await updateProfile({ theme });
    },
    [updateProfile]
  );

  const toggleTheme = useCallback(async () => {
    const nextTheme: ThemePreference = resolvedTheme === 'dark' ? 'light' : 'dark';
    await updateProfile({ theme: nextTheme });
  }, [resolvedTheme, updateProfile]);

  const enableBrowserPushNotifications = useCallback(async () => {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const perm = await requestBrowserNotificationPermission(baseUrl);
    setNotificationPermission(perm);
    if (perm === 'granted') {
      const reg = await registerNotificationServiceWorker(baseUrl);
      if (reg) setSwReady(true);
      setNotifPrefs({ ...notifPrefs, browserPushEnabled: true });
      if (!workspace.profile.notificationsEnabled) {
        await updateProfile({ notificationsEnabled: true });
      }
    }
    return perm;
  }, [notifPrefs, setNotifPrefs, workspace.profile.notificationsEnabled, updateProfile]);

  const sendTestPushNotification = useCallback(async () => {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const perm = await enableBrowserPushNotifications();
    if (perm !== 'granted') return false;
    return dispatchBrowserNotification(
      {
        title: 'NEET Compass Alerts Active',
        body: 'You will receive focus timer completion alerts and daily revision reminders.',
        tag: 'neet-compass-test',
        page: 'home',
      },
      baseUrl
    );
  }, [enableBrowserPushNotifications]);

  // Scheduled daily study/revision push reminder check while workspace is open
  useEffect(() => {
    if (
      mode === 'unselected' ||
      loading ||
      !workspace.profile.notificationsEnabled ||
      !notifPrefs.browserPushEnabled ||
      notificationPermission !== 'granted'
    ) {
      return;
    }

    const baseUrl = import.meta.env.BASE_URL || '/';
    const checkAndDispatch = () => {
      const now = new Date();
      const todayStr = toLocalDateStr(now);
      const lastSent = localStorage.getItem(LAST_PUSH_DATE_KEY);
      if (
        !shouldTriggerDailyReminderNow({
          now,
          todayStr,
          targetTimeHHMM: notifPrefs.dailyReminderTime,
          lastSentDate: lastSent,
        })
      ) {
        return;
      }

      const payloads = buildDueNotificationPayloads({
        todayStr,
        notificationsEnabled: workspace.profile.notificationsEnabled,
        prefs: notifPrefs,
        dailyStudyGoalHours: workspace.profile.dailyStudyGoalHours,
        revisions: workspace.revisions,
        tasks: workspace.tasks,
        sessions: workspace.sessions,
      });

      if (payloads.length === 0) return;
      localStorage.setItem(LAST_PUSH_DATE_KEY, todayStr);
      void dispatchBrowserNotification(payloads[0], baseUrl);
    };

    checkAndDispatch();
    const timer = window.setInterval(checkAndDispatch, 60000);
    return () => window.clearInterval(timer);
  }, [
    mode,
    loading,
    workspace.profile.notificationsEnabled,
    workspace.profile.dailyStudyGoalHours,
    workspace.revisions,
    workspace.tasks,
    workspace.sessions,
    notifPrefs,
    notificationPermission,
  ]);

  const updateChapterChecklist = useCallback(
    async (chapterId: string, key: keyof ChapterChecklist, val: boolean) => {
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const nextChecklist = { ...ch.checklist, [key]: val };
      const nextDraft: ChapterRecord = { ...ch, checklist: nextChecklist };
      const pct = calculateChapterCompletion(nextDraft);
      // Do not mark entire chapter completed just because one activity is completed
      let nextStatus: ChapterStatus = ch.status;
      if (pct > 0 && ch.status === 'Not Started') {
        nextStatus = 'In Progress';
      } else if (pct === 0 && ch.status === 'In Progress') {
        nextStatus = 'Not Started';
      }
      const todayStr = toLocalDateStr();
      const nextLastStudied = val ? todayStr : ch.lastStudiedDate;

      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) =>
          c.id === chapterId
            ? { ...c, checklist: nextChecklist, status: nextStatus, lastStudiedDate: nextLastStudied }
            : c
        ),
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), {
            checklist: nextChecklist,
            status: nextStatus,
            lastStudiedDate: nextLastStudied,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const toggleChapterTopic = useCallback(
    async (chapterId: string, topicId: string) => {
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const nextTopics = ch.topics.map((t) =>
        t.id === topicId ? { ...t, completed: !t.completed } : t
      );
      const anyDone = nextTopics.some((t) => t.completed);
      const nextStatus: ChapterStatus =
        anyDone && ch.status === 'Not Started' ? 'In Progress' : ch.status;

      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) =>
          c.id === chapterId ? { ...c, topics: nextTopics, status: nextStatus } : c
        ),
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), {
            topics: nextTopics,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const addChapterTopic = useCallback(
    async (chapterId: string, topicName: string) => {
      const trimmed = topicName.trim().slice(0, 160);
      if (!trimmed) return;
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch || ch.topics.length >= 80) return;
      const nextTopics = [
        ...ch.topics,
        { id: `tp_${Date.now().toString(36)}`, name: trimmed, completed: false },
      ];
      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) => (c.id === chapterId ? { ...c, topics: nextTopics } : c)),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), { topics: nextTopics, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const renameChapterTopic = useCallback(
    async (chapterId: string, topicId: string, newName: string) => {
      const trimmed = newName.trim().slice(0, 160);
      if (!trimmed) return;
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const nextTopics = ch.topics.map((t) => (t.id === topicId ? { ...t, name: trimmed } : t));
      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) => (c.id === chapterId ? { ...c, topics: nextTopics } : c)),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), { topics: nextTopics, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const deleteChapterTopic = useCallback(
    async (chapterId: string, topicId: string) => {
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const nextTopics = ch.topics.filter((t) => t.id !== topicId);
      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) => (c.id === chapterId ? { ...c, topics: nextTopics } : c)),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), { topics: nextTopics, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const updateChapterStatus = useCallback(
    async (chapterId: string, status: ChapterStatus) => {
      const todayStr = toLocalDateStr();
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const lastStudiedDate = status !== 'Not Started' ? todayStr : ch.lastStudiedDate;

      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) =>
          c.id === chapterId ? { ...c, status, lastStudiedDate } : c
        ),
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), {
            status,
            lastStudiedDate,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const updateChapterMeta = useCallback(
    async (
      chapterId: string,
      patch: { name?: string; estimatedHours?: number; difficulty?: ChapterDifficulty }
    ) => {
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const nextName = patch.name !== undefined ? patch.name.trim().slice(0, 200) || ch.name : ch.name;
      const nextHours =
        patch.estimatedHours !== undefined
          ? Math.max(1, Math.min(500, Number(patch.estimatedHours) || ch.estimatedHours))
          : ch.estimatedHours;
      const nextDiff = patch.difficulty ?? ch.difficulty;

      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) =>
          c.id === chapterId
            ? { ...c, name: nextName, estimatedHours: nextHours, difficulty: nextDiff }
            : c
        ),
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await updateDoc(doc(db, path), {
            name: nextName,
            estimatedHours: nextHours,
            difficulty: nextDiff,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const addCustomChapter = useCallback(
    async (input: {
      classLevel: ClassLevel;
      subject: SubjectName;
      name: string;
      estimatedHours: number;
      difficulty: ChapterDifficulty;
      topics: string[];
    }) => {
      const id = `custom_${Date.now().toString(36)}`;
      const existingInGroup = workspace.chapters.filter(
        (c) => c.classLevel === input.classLevel && c.subject === input.subject
      );
      const maxOrder = existingInGroup.reduce((m, c) => Math.max(m, c.order), 0);

      const newChapter: ChapterRecord = {
        id,
        userId: currentUid,
        classLevel: input.classLevel,
        subject: input.subject,
        name: input.name.trim().slice(0, 200),
        order: maxOrder + 1,
        estimatedHours: Math.max(1, Math.min(500, input.estimatedHours || 10)),
        difficulty: input.difficulty,
        status: 'Not Started',
        studyMinutes: 0,
        questionsSolved: 0,
        lastStudiedDate: '',
        nextRevisionDate: '',
        topics: input.topics
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 60)
          .map((t, i) => ({ id: `${id}_t${i + 1}`, name: t.slice(0, 160), completed: false })),
        checklist: { ...EMPTY_CHECKLIST },
      };

      setWorkspace((prev) => ({ ...prev, chapters: [...prev.chapters, newChapter] }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...newChapter,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [workspace.chapters, currentUid, isFirebase]
  );

  const restoreDeletedChapter = useCallback(
    async (chapterId: string) => {
      const officialChapter = buildInitialChaptersForUser(currentUid).find(
        (chapter) => chapter.id === chapterId
      );
      if (!officialChapter || workspace.chapters.some((chapter) => chapter.id === chapterId)) return;

      setWorkspace((prev) => ({
        ...prev,
        chapters: [...prev.chapters, officialChapter],
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await setDoc(doc(db, path), {
            ...officialChapter,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [workspace.chapters, currentUid, isFirebase]
  );

  const deleteChapter = useCallback(
    async (chapterId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        chapters: prev.chapters.filter((c) => c.id !== chapterId),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/chapters/${chapterId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [currentUid, isFirebase]
  );

  // Tasks
  const addTask = useCallback(
    async (input: Omit<StudyTask, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const id = `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = sanitizeTaskForSave({
        ...input,
        id,
        userId: currentUid,
      });

      setWorkspace((prev) => ({ ...prev, tasks: [clean, ...prev.tasks] }));

      if (isFirebase) {
        const path = `users/${currentUid}/tasks/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [currentUid, isFirebase]
  );

  const toggleTaskCompletion = useCallback(
    async (taskId: string, actualMinutes?: number, questionsSolved?: number) => {
      const task = workspace.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const nextCompleted = !task.completed;
      const nextActual =
        actualMinutes !== undefined
          ? actualMinutes
          : nextCompleted && task.actualMinutes === 0
            ? task.estimatedMinutes
            : task.actualMinutes;
      const nextQuestions = questionsSolved !== undefined ? questionsSolved : task.questionsSolved;
      const nextBacklog = nextCompleted ? false : task.isBacklog;

      setWorkspace((prev) => {
        const nextTasks = prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                completed: nextCompleted,
                actualMinutes: nextActual,
                questionsSolved: nextQuestions,
                isBacklog: nextBacklog,
              }
            : t
        );
        // If completing task with questions solved, reflect delta on chapter
        const qDelta = nextCompleted ? nextQuestions : -(task.questionsSolved || 0);
        const nextChapters = prev.chapters.map((c) => {
          if (c.id !== task.chapterId) return c;
          return {
            ...c,
            questionsSolved: Math.max(0, (c.questionsSolved || 0) + qDelta),
            lastStudiedDate: nextCompleted ? toLocalDateStr() : c.lastStudiedDate,
            status:
              nextCompleted && c.status === 'Not Started' ? ('In Progress' as const) : c.status,
          };
        });
        return { ...prev, tasks: nextTasks, chapters: nextChapters };
      });

      if (isFirebase) {
        const taskPath = `users/${currentUid}/tasks/${taskId}`;
        try {
          await updateDoc(doc(db, taskPath), {
            completed: nextCompleted,
            actualMinutes: nextActual,
            questionsSolved: nextQuestions,
            isBacklog: nextBacklog,
            updatedAt: serverTimestamp(),
          });
          const ch = workspace.chapters.find((c) => c.id === task.chapterId);
          if (ch) {
            const qDelta = nextCompleted ? nextQuestions : -(task.questionsSolved || 0);
            const chPath = `users/${currentUid}/chapters/${ch.id}`;
            await updateDoc(doc(db, chPath), {
              questionsSolved: Math.max(0, (ch.questionsSolved || 0) + qDelta),
              lastStudiedDate: nextCompleted ? toLocalDateStr() : ch.lastStudiedDate,
              status: nextCompleted && ch.status === 'Not Started' ? 'In Progress' : ch.status,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, taskPath);
        }
      }
    },
    [workspace.tasks, workspace.chapters, isFirebase, currentUid]
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<StudyTask>) => {
      const task = workspace.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const merged = sanitizeTaskForSave({ ...task, ...patch });
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? merged : t)),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/tasks/${taskId}`;
        try {
          await updateDoc(doc(db, path), {
            date: merged.date,
            topicName: merged.topicName,
            taskType: merged.taskType,
            estimatedMinutes: merged.estimatedMinutes,
            priority: merged.priority,
            deadline: merged.deadline,
            isBacklog: merged.isBacklog,
            originalDate: merged.originalDate,
            notes: merged.notes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.tasks, isFirebase, currentUid]
  );

  const rescheduleTask = useCallback(
    async (taskId: string, newDate: string) => {
      const task = workspace.tasks.find((t) => t.id === taskId);
      if (!task) return;
      await updateTask(taskId, {
        date: newDate,
        isBacklog: false,
        originalDate: task.originalDate || task.date,
      });
    },
    [workspace.tasks, updateTask]
  );

  const moveOverdueTasksToBacklog = useCallback(async () => {
    const todayStr = toLocalDateStr();
    const overdue = workspace.tasks.filter(
      (t) => !t.completed && !t.isBacklog && t.date < todayStr
    );
    if (overdue.length === 0) return 0;

    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        !t.completed && !t.isBacklog && t.date < todayStr
          ? { ...t, isBacklog: true, originalDate: t.originalDate || t.date }
          : t
      ),
    }));

    if (isFirebase) {
      for (const t of overdue) {
        const path = `users/${currentUid}/tasks/${t.id}`;
        try {
          await updateDoc(doc(db, path), {
            isBacklog: true,
            originalDate: t.originalDate || t.date,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    }
    return overdue.length;
  }, [workspace.tasks, isFirebase, currentUid]);

  const deleteTask = useCallback(
    async (taskId: string) => {
      setWorkspace((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
      if (isFirebase) {
        const path = `users/${currentUid}/tasks/${taskId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  // Study Sessions (Focus Timer)
  const logStudySession = useCallback(
    async (input: Omit<StudySession, 'id' | 'userId' | 'createdAt'>) => {
      const id = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = sanitizeSessionForSave({
        ...input,
        id,
        userId: currentUid,
      });
      const addedMinutes = Number((clean.durationSeconds / 60).toFixed(2));
      const ch = workspace.chapters.find((c) => c.id === clean.chapterId);

      setWorkspace((prev) => ({
        ...prev,
        sessions: [clean, ...prev.sessions],
        chapters: prev.chapters.map((c) =>
          c.id === clean.chapterId
            ? {
                ...c,
                studyMinutes: Number(((c.studyMinutes || 0) + addedMinutes).toFixed(2)),
                lastStudiedDate: clean.date,
                status: c.status === 'Not Started' ? ('In Progress' as const) : c.status,
              }
            : c
        ),
      }));

      if (isFirebase) {
        const sessPath = `users/${currentUid}/sessions/${id}`;
        try {
          await setDoc(doc(db, sessPath), {
            ...clean,
            createdAt: serverTimestamp(),
          });
          if (ch) {
            const chPath = `users/${currentUid}/chapters/${ch.id}`;
            await updateDoc(doc(db, chPath), {
              studyMinutes: Number(((ch.studyMinutes || 0) + addedMinutes).toFixed(2)),
              lastStudiedDate: clean.date,
              status: ch.status === 'Not Started' ? 'In Progress' : ch.status,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, sessPath);
        }
      }
    },
    [currentUid, isFirebase, workspace.chapters]
  );

  // Revisions
  const scheduleRevisionsForChapter = useCallback(
    async (chapterId: string, topicName: string, baseDate = toLocalDateStr()) => {
      const ch = workspace.chapters.find((c) => c.id === chapterId);
      if (!ch) return;
      const items = buildRevisionScheduleItems({
        userId: currentUid,
        chapter: ch,
        topicName,
        baseDate,
        intervals: workspace.profile.revisionIntervals,
      }).map(sanitizeRevisionForSave);

      const earliestDate = items[0]?.scheduledDate || '';
      setWorkspace((prev) => ({
        ...prev,
        revisions: [...items, ...prev.revisions],
        chapters: prev.chapters.map((c) =>
          c.id === chapterId ? { ...c, nextRevisionDate: earliestDate } : c
        ),
      }));

      if (isFirebase) {
        try {
          const batch = writeBatch(db);
          for (const item of items) {
            batch.set(doc(db, 'users', currentUid, 'revisions', item.id), {
              ...item,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          if (earliestDate) {
            batch.update(doc(db, 'users', currentUid, 'chapters', chapterId), {
              nextRevisionDate: earliestDate,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUid}/revisions`);
        }
      }
    },
    [workspace.chapters, workspace.profile.revisionIntervals, currentUid, isFirebase]
  );

  const completeRevision = useCallback(
    async (revisionId: string, recallRating: number, notes?: string) => {
      const rev = workspace.revisions.find((r) => r.id === revisionId);
      if (!rev || rev.status === 'completed') return;
      const todayStr = toLocalDateStr();
      const rating = Math.max(1, Math.min(5, Math.round(recallRating)));
      const nextNotes = notes !== undefined ? notes.slice(0, 1000) : rev.notes;

      setWorkspace((prev) => ({
        ...prev,
        revisions: prev.revisions.map((r) =>
          r.id === revisionId
            ? {
                ...r,
                status: 'completed',
                completedDate: todayStr,
                recallRating: rating,
                notes: nextNotes,
              }
            : r
        ),
      }));

      if (isFirebase) {
        const path = `users/${currentUid}/revisions/${revisionId}`;
        try {
          await updateDoc(doc(db, path), {
            status: 'completed',
            completedDate: todayStr,
            recallRating: rating,
            notes: nextNotes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.revisions, isFirebase, currentUid]
  );

  const rescheduleRevision = useCallback(
    async (revisionId: string, newDate: string) => {
      const rev = workspace.revisions.find((r) => r.id === revisionId);
      if (!rev || rev.status === 'completed') return;
      setWorkspace((prev) => ({
        ...prev,
        revisions: prev.revisions.map((r) =>
          r.id === revisionId ? { ...r, scheduledDate: newDate } : r
        ),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/revisions/${revisionId}`;
        try {
          await updateDoc(doc(db, path), {
            scheduledDate: newDate,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [workspace.revisions, isFirebase, currentUid]
  );

  const deleteRevision = useCallback(
    async (revisionId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        revisions: prev.revisions.filter((r) => r.id !== revisionId),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/revisions/${revisionId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  // Tests
  const addTestRecord = useCallback(
    async (input: Omit<TestRecord, 'id' | 'userId' | 'createdAt'>) => {
      const id = `test_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = sanitizeTestForSave({ ...input, id, userId: currentUid });
      setWorkspace((prev) => ({ ...prev, tests: [clean, ...prev.tests] }));

      if (isFirebase) {
        const path = `users/${currentUid}/tests/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...clean,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [currentUid, isFirebase]
  );

  const deleteTestRecord = useCallback(
    async (testId: string) => {
      setWorkspace((prev) => ({ ...prev, tests: prev.tests.filter((t) => t.id !== testId) }));
      if (isFirebase) {
        const path = `users/${currentUid}/tests/${testId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  // Mistakes
  const addMistake = useCallback(
    async (input: Omit<MistakeEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const id = `mis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = sanitizeMistakeForSave({ ...input, id, userId: currentUid });
      setWorkspace((prev) => ({ ...prev, mistakes: [clean, ...prev.mistakes] }));

      if (isFirebase) {
        const path = `users/${currentUid}/mistakes/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [currentUid, isFirebase]
  );

  const updateMistakeStatus = useCallback(
    async (mistakeId: string, status: MistakeStatus) => {
      setWorkspace((prev) => ({
        ...prev,
        mistakes: prev.mistakes.map((m) => (m.id === mistakeId ? { ...m, status } : m)),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/mistakes/${mistakeId}`;
        try {
          await updateDoc(doc(db, path), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  const deleteMistake = useCallback(
    async (mistakeId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/mistakes/${mistakeId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  // Resources
  const addResource = useCallback(
    async (input: Omit<ResourceItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const id = `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = sanitizeResourceForSave({ ...input, id, userId: currentUid });
      setWorkspace((prev) => ({ ...prev, resources: [clean, ...prev.resources] }));

      if (isFirebase) {
        const path = `users/${currentUid}/resources/${id}`;
        try {
          await setDoc(doc(db, path), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [currentUid, isFirebase]
  );

  const deleteResource = useCallback(
    async (resourceId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        resources: prev.resources.filter((r) => r.id !== resourceId),
      }));
      if (isFirebase) {
        const path = `users/${currentUid}/resources/${resourceId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [isFirebase, currentUid]
  );

  const neetExamDate = extras.neetExamDate || getDefaultNeetExamDate(workspace.profile.targetYear);

  const setNeetExamDate = useCallback((dateStr: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
    setExtras((prev) => ({ ...prev, neetExamDate: dateStr }));
  }, []);

  const addMcqLog = useCallback(
    async (input: Omit<DailyMcqLog, 'id' | 'incorrect' | 'createdAt'>) => {
      const attempted = Math.max(1, Math.min(2000, Math.round(input.attempted)));
      const correct = Math.max(0, Math.min(attempted, Math.round(input.correct)));
      const incorrect = Math.max(0, attempted - correct);
      const entry: DailyMcqLog = {
        id: `mcq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        date: input.date || toLocalDateStr(),
        subject: input.subject,
        chapterId: input.chapterId,
        chapterName: input.chapterName,
        attempted,
        correct,
        incorrect,
        notes: (input.notes || '').trim().slice(0, 300),
        createdAt: new Date().toISOString(),
      };
      setExtras((prev) => ({ ...prev, mcqLogs: [entry, ...prev.mcqLogs] }));

      // Also reflect solved questions on the linked chapter cleanly
      const ch = workspace.chapters.find((c) => c.id === entry.chapterId);
      if (ch) {
        const nextQ = Math.max(0, (ch.questionsSolved || 0) + attempted);
        const nextStatus: ChapterStatus = ch.status === 'Not Started' ? 'In Progress' : ch.status;
        setWorkspace((prev) => ({
          ...prev,
          chapters: prev.chapters.map((c) =>
            c.id === ch.id
              ? { ...c, questionsSolved: nextQ, lastStudiedDate: entry.date, status: nextStatus }
              : c
          ),
        }));
        if (isFirebase) {
          const chPath = `users/${currentUid}/chapters/${ch.id}`;
          try {
            await updateDoc(doc(db, chPath), {
              questionsSolved: nextQ,
              lastStudiedDate: entry.date,
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, chPath);
          }
        }
      }
    },
    [workspace.chapters, isFirebase, currentUid]
  );

  const deleteMcqLog = useCallback((id: string) => {
    setExtras((prev) => ({ ...prev, mcqLogs: prev.mcqLogs.filter((m) => m.id !== id) }));
  }, []);

  const updateSubjectTargets = useCallback((targets: DailySubjectTargets) => {
    setExtras((prev) => ({ ...prev, subjectTargets: targets }));
  }, []);

  const addFocusBreakSeconds = useCallback((seconds: number) => {
    const cleanSecs = Math.max(0, Math.round(seconds));
    if (cleanSecs === 0) return;
    const today = toLocalDateStr();
    setExtras((prev) => ({
      ...prev,
      focusBreakDate: today,
      focusBreakSecondsToday:
        (prev.focusBreakDate === today ? prev.focusBreakSecondsToday : 0) + cleanSecs,
    }));
  }, []);

  // Backup / Restore
  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'Zoon',
        version: 2,
        data: workspace,
        extras: {
          neetExamDate,
          mcqLogs: extras.mcqLogs,
          subjectTargets: extras.subjectTargets,
        },
      },
      null,
      2
    );
  }, [workspace, neetExamDate, extras.mcqLogs, extras.subjectTargets]);

  const importBackupJson = useCallback(
    async (jsonStr: string) => {
      const parsed = JSON.parse(jsonStr);
      const data: WorkspaceSnapshot = parsed?.data ? parsed.data : parsed;
      if (!data?.profile || !Array.isArray(data?.chapters)) {
        throw new Error('Invalid Zoon backup file.');
      }
      if (parsed?.extras) {
        setExtras((prev) => ({
          ...prev,
          neetExamDate: parsed.extras.neetExamDate || prev.neetExamDate,
          mcqLogs: Array.isArray(parsed.extras.mcqLogs) ? parsed.extras.mcqLogs : prev.mcqLogs,
          subjectTargets: parsed.extras.subjectTargets || prev.subjectTargets,
        }));
      }

      if (isFirebase) {
        const uid = currentUid;
        const cleanProfile = sanitizeUserProfileForSave({
          ...data.profile,
          uid,
          email: firebaseUser?.email || data.profile.email,
        });
        await updateProfile(cleanProfile);

        // Upsert chapters & records in batches
        const writeCollection = async <T extends { id: string }>(
          sub: string,
          items: T[],
          withUpdatedAt = true
        ) => {
          for (let i = 0; i < items.length; i += 40) {
            const batch = writeBatch(db);
            for (const item of items.slice(i, i + 40)) {
              const ref = doc(db, 'users', uid, sub, item.id);
              batch.set(ref, {
                ...item,
                userId: uid,
                createdAt: serverTimestamp(),
                ...(withUpdatedAt ? { updatedAt: serverTimestamp() } : {}),
              });
            }
            await batch.commit();
          }
        };

        await writeCollection('chapters', data.chapters, true);
        await writeCollection('tasks', data.tasks || [], true);
        await writeCollection('sessions', data.sessions || [], false);
        await writeCollection('revisions', data.revisions || [], true);
        await writeCollection('tests', data.tests || [], false);
        await writeCollection('mistakes', data.mistakes || [], true);
        await writeCollection('resources', data.resources || [], true);
      } else {
        setWorkspace({
          profile: sanitizeUserProfileForSave({ ...data.profile, uid: currentUid }),
          chapters: data.chapters,
          tasks: data.tasks || [],
          sessions: data.sessions || [],
          revisions: data.revisions || [],
          tests: data.tests || [],
          mistakes: data.mistakes || [],
          resources: data.resources || [],
        });
      }
    },
    [isFirebase, currentUid, firebaseUser, updateProfile]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      mode,
      firebaseUser,
      loading,
      syncError,
      clearSyncError,
      isOnline,
      needsProfileSetup,
      resolvedTheme,
      profile: workspace.profile,
      chapters: workspace.chapters,
      tasks: workspace.tasks,
      sessions: workspace.sessions,
      revisions: workspace.revisions,
      tests: workspace.tests,
      mistakes: workspace.mistakes,
      resources: workspace.resources,
      notifPrefs,
      setNotifPrefs,
      notificationPermission,
      swReady,
      enableBrowserPushNotifications,
      sendTestPushNotification,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signInWithGoogle,
      enterLocalWorkspace,
      enterDemoWorkspace,
      resetDemoWorkspace,
      signOutWorkspace,
      updateProfile,
      uploadAvatar,
      setThemePreference,
      toggleTheme,
      updateChapterChecklist,
      toggleChapterTopic,
      addChapterTopic,
      renameChapterTopic,
      deleteChapterTopic,
      updateChapterStatus,
      updateChapterMeta,
      addCustomChapter,
      restoreDeletedChapter,
      deleteChapter,
      addTask,
      toggleTaskCompletion,
      updateTask,
      deleteTask,
      rescheduleTask,
      moveOverdueTasksToBacklog,
      logStudySession,
      scheduleRevisionsForChapter,
      completeRevision,
      rescheduleRevision,
      deleteRevision,
      addTestRecord,
      deleteTestRecord,
      addMistake,
      updateMistakeStatus,
      deleteMistake,
      addResource,
      deleteResource,
      neetExamDate,
      setNeetExamDate,
      mcqLogs: extras.mcqLogs,
      addMcqLog,
      deleteMcqLog,
      subjectTargets: extras.subjectTargets,
      updateSubjectTargets,
      focusBreakSecondsToday: extras.focusBreakSecondsToday,
      addFocusBreakSeconds,
      exportBackupJson,
      importBackupJson,
    }),
    [
      mode,
      firebaseUser,
      loading,
      syncError,
      clearSyncError,
      isOnline,
      needsProfileSetup,
      resolvedTheme,
      workspace,
      notifPrefs,
      setNotifPrefs,
      notificationPermission,
      swReady,
      enableBrowserPushNotifications,
      sendTestPushNotification,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      signInWithGoogle,
      enterLocalWorkspace,
      enterDemoWorkspace,
      resetDemoWorkspace,
      signOutWorkspace,
      updateProfile,
      uploadAvatar,
      setThemePreference,
      toggleTheme,
      updateChapterChecklist,
      toggleChapterTopic,
      addChapterTopic,
      renameChapterTopic,
      deleteChapterTopic,
      updateChapterStatus,
      updateChapterMeta,
      addCustomChapter,
      restoreDeletedChapter,
      deleteChapter,
      addTask,
      toggleTaskCompletion,
      updateTask,
      deleteTask,
      rescheduleTask,
      moveOverdueTasksToBacklog,
      logStudySession,
      scheduleRevisionsForChapter,
      completeRevision,
      rescheduleRevision,
      deleteRevision,
      addTestRecord,
      deleteTestRecord,
      addMistake,
      updateMistakeStatus,
      deleteMistake,
      addResource,
      deleteResource,
      neetExamDate,
      setNeetExamDate,
      extras,
      addMcqLog,
      deleteMcqLog,
      updateSubjectTargets,
      addFocusBreakSeconds,
      exportBackupJson,
      importBackupJson,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
