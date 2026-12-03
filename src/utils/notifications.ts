import { NavPage, NotificationPreferences, RevisionItem, StudySession, StudyTask } from '../types/neet';

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

export interface PushNotificationPayload {
  title: string;
  body: string;
  tag: string;
  page: NavPage;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  dailyGoal: true,
  revisions: true,
  pendingTasks: true,
  upcomingTests: true,
  unfinishedPlans: true,
  browserPushEnabled: false,
  focusTimerAlerts: true,
  dailyReminderTime: '20:00',
};

export function normalizeNotificationPreferences(
  raw?: Partial<NotificationPreferences> | null
): NotificationPreferences {
  const timeVal =
    typeof raw?.dailyReminderTime === 'string' && /^\d{2}:\d{2}$/.test(raw.dailyReminderTime)
      ? raw.dailyReminderTime
      : DEFAULT_NOTIFICATION_PREFS.dailyReminderTime;
  return {
    dailyGoal: raw?.dailyGoal ?? DEFAULT_NOTIFICATION_PREFS.dailyGoal,
    revisions: raw?.revisions ?? DEFAULT_NOTIFICATION_PREFS.revisions,
    pendingTasks: raw?.pendingTasks ?? DEFAULT_NOTIFICATION_PREFS.pendingTasks,
    upcomingTests: raw?.upcomingTests ?? DEFAULT_NOTIFICATION_PREFS.upcomingTests,
    unfinishedPlans: raw?.unfinishedPlans ?? DEFAULT_NOTIFICATION_PREFS.unfinishedPlans,
    browserPushEnabled: raw?.browserPushEnabled ?? DEFAULT_NOTIFICATION_PREFS.browserPushEnabled,
    focusTimerAlerts: raw?.focusTimerAlerts ?? DEFAULT_NOTIFICATION_PREFS.focusTimerAlerts,
    dailyReminderTime: timeVal,
  };
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export async function registerNotificationServiceWorker(
  baseUrl = '/'
): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!swRegistrationPromise) {
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const swUrl = `${normalizedBase}service-worker.js`;
    swRegistrationPromise = navigator.serviceWorker
      .register(swUrl, { scope: normalizedBase })
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function requestBrowserNotificationPermission(
  baseUrl = '/'
): Promise<BrowserNotificationPermission> {
  if (!isNotificationSupported()) return 'unsupported';
  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission === 'granted') {
    await registerNotificationServiceWorker(baseUrl);
  }
  return permission;
}

export async function dispatchBrowserNotification(
  payload: PushNotificationPayload,
  baseUrl = '/'
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    const reg = await registerNotificationServiceWorker(baseUrl);
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        data: { page: payload.page },
      });
      return true;
    }
  } catch {
    // Fall back to direct Notification constructor below
  }

  try {
    new Notification(payload.title, {
      body: payload.body,
      tag: payload.tag,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Pure helper to determine if the scheduled daily study reminder should fire now.
 */
export function shouldTriggerDailyReminderNow(input: {
  now: Date;
  todayStr: string;
  targetTimeHHMM: string;
  lastSentDate: string | null;
}): boolean {
  if (input.lastSentDate === input.todayStr) return false;
  if (!/^\d{2}:\d{2}$/.test(input.targetTimeHHMM)) return false;

  const [hh, mm] = input.targetTimeHHMM.split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;

  const currentMinutes = input.now.getHours() * 60 + input.now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  return currentMinutes >= targetMinutes;
}

/**
 * Pure helper that converts current NEET study metrics into deduplicated push notification payloads.
 */
export function buildDueNotificationPayloads(input: {
  todayStr: string;
  notificationsEnabled: boolean;
  prefs: NotificationPreferences;
  dailyStudyGoalHours: number;
  revisions: RevisionItem[];
  tasks: StudyTask[];
  sessions: StudySession[];
}): PushNotificationPayload[] {
  if (!input.notificationsEnabled || !input.prefs.browserPushEnabled) {
    return [];
  }

  const payloads: PushNotificationPayload[] = [];

  const overdueRevisions = input.revisions.filter(
    (r) => r.status === 'pending' && r.scheduledDate <= input.todayStr
  );
  if (input.prefs.revisions && overdueRevisions.length > 0) {
    payloads.push({
      title: `${overdueRevisions.length} NEET revision${overdueRevisions.length > 1 ? 's' : ''} due`,
      body: `Next up: ${overdueRevisions[0].chapterName} (Day ${overdueRevisions[0].intervalDay})`,
      tag: `neet-rev-${input.todayStr}`,
      page: 'revision',
    });
  }

  const pendingToday = input.tasks.filter(
    (t) => t.date === input.todayStr && !t.completed && !t.isBacklog
  );
  if (input.prefs.pendingTasks && pendingToday.length > 0) {
    payloads.push({
      title: `${pendingToday.length} study task${pendingToday.length > 1 ? 's' : ''} left today`,
      body: `Focus on ${pendingToday[0].chapterName} (${pendingToday[0].estimatedMinutes} min)`,
      tag: `neet-tasks-${input.todayStr}`,
      page: 'my-day',
    });
  }

  const upcomingTests = input.tasks
    .filter((t) => t.taskType === 'Give chapter test' && !t.completed && t.date >= input.todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (input.prefs.upcomingTests && upcomingTests.length > 0) {
    payloads.push({
      title: 'Upcoming Chapter Test',
      body: `${upcomingTests[0].chapterName} scheduled for ${
        upcomingTests[0].date === input.todayStr ? 'today' : upcomingTests[0].date
      }`,
      tag: `neet-test-${input.todayStr}`,
      page: 'tests',
    });
  }

  const todayMinutes = input.sessions
    .filter((s) => s.date === input.todayStr)
    .reduce((acc, s) => acc + Math.round(s.durationSeconds / 60), 0);
  const goalMinutes = Math.round(input.dailyStudyGoalHours * 60);
  if (input.prefs.dailyGoal && todayMinutes < goalMinutes) {
    const loggedHours = Math.round((todayMinutes / 60) * 10) / 10;
    payloads.push({
      title: 'Daily Study Goal Check-In',
      body: `${loggedHours}h of ${input.dailyStudyGoalHours}h logged today. Start a focus session to stay on track.`,
      tag: `neet-goal-${input.todayStr}`,
      page: 'focus',
    });
  }

  return payloads;
}
