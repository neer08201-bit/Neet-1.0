import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDueNotificationPayloads,
  DEFAULT_NOTIFICATION_PREFS,
  normalizeNotificationPreferences,
  shouldTriggerDailyReminderNow,
} from './notifications';
import { RevisionItem, StudySession, StudyTask } from '../types/neet';

test('normalizeNotificationPreferences preserves defaults when legacy prefs omit push keys', () => {
  const normalized = normalizeNotificationPreferences({
    dailyGoal: false,
    revisions: true,
    pendingTasks: true,
    upcomingTests: false,
    unfinishedPlans: true,
  });
  assert.equal(normalized.dailyGoal, false);
  assert.equal(normalized.upcomingTests, false);
  assert.equal(normalized.browserPushEnabled, false);
  assert.equal(normalized.focusTimerAlerts, true);
  assert.equal(normalized.dailyReminderTime, '20:00');
});

test('shouldTriggerDailyReminderNow fires once on or after target time on a new day', () => {
  const beforeTime = new Date(2026, 11, 2, 19, 45, 0);
  const atTime = new Date(2026, 11, 2, 20, 0, 0);
  const afterTime = new Date(2026, 11, 2, 21, 15, 0);

  assert.equal(
    shouldTriggerDailyReminderNow({
      now: beforeTime,
      todayStr: '2026-12-02',
      targetTimeHHMM: '20:00',
      lastSentDate: null,
    }),
    false
  );

  assert.equal(
    shouldTriggerDailyReminderNow({
      now: atTime,
      todayStr: '2026-12-02',
      targetTimeHHMM: '20:00',
      lastSentDate: null,
    }),
    true
  );

  assert.equal(
    shouldTriggerDailyReminderNow({
      now: afterTime,
      todayStr: '2026-12-02',
      targetTimeHHMM: '20:00',
      lastSentDate: '2026-12-02',
    }),
    false
  );
});

test('buildDueNotificationPayloads respects master toggle, browserPushEnabled, and active categories', () => {
  const revisions: RevisionItem[] = [
    {
      id: 'r1',
      userId: 'u1',
      classLevel: '11',
      subject: 'Physics',
      chapterId: 'p11_laws_motion',
      chapterName: 'Laws of Motion',
      topicName: 'Friction',
      scheduledDate: '2026-12-02',
      intervalDay: 3,
      status: 'pending',
      completedDate: '',
      recallRating: 0,
      notes: '',
    },
  ];
  const tasks: StudyTask[] = [
    {
      id: 't1',
      userId: 'u1',
      date: '2026-12-02',
      classLevel: '12',
      subject: 'Botany',
      chapterId: 'b12_genetics',
      chapterName: 'Molecular Basis of Inheritance',
      topicName: '',
      taskType: 'Give chapter test',
      estimatedMinutes: 60,
      actualMinutes: 0,
      priority: 'High',
      deadline: '',
      completed: false,
      isBacklog: false,
      originalDate: '',
      notes: '',
      questionsSolved: 0,
    },
  ];
  const sessions: StudySession[] = [];

  assert.equal(
    buildDueNotificationPayloads({
      todayStr: '2026-12-02',
      notificationsEnabled: true,
      prefs: { ...DEFAULT_NOTIFICATION_PREFS, browserPushEnabled: false },
      dailyStudyGoalHours: 8,
      revisions,
      tasks,
      sessions,
    }).length,
    0
  );

  const payloads = buildDueNotificationPayloads({
    todayStr: '2026-12-02',
    notificationsEnabled: true,
    prefs: { ...DEFAULT_NOTIFICATION_PREFS, browserPushEnabled: true },
    dailyStudyGoalHours: 8,
    revisions,
    tasks,
    sessions,
  });

  assert.equal(payloads.length, 4);
  assert.deepEqual(
    payloads.map((p) => p.page),
    ['revision', 'my-day', 'tests', 'focus']
  );
});
