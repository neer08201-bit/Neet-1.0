import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isValidId,
  sanitizeUserProfileForSave,
  validateMistakeInput,
  validateResourceInput,
  validateTaskInput,
  validateTestInput,
} from './src/utils/validation';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules enforces default-deny, email_verified/password isolation, and zero blanket reads', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /request\.auth\.token\.firebase\.sign_in_provider != 'anonymous'/);
  assert.ok(!/allow (read|list): if isSignedIn\(\);/.test(rulesContent), 'Must not allow blanket signed-in reads');
  assert.match(rulesContent, /allow list: if isOwner\(userId\) && resource\.data\.userId == request\.auth\.uid/);
  assert.match(rulesContent, /existing\(\)\.status == 'pending'/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.email == existing\(\)\.email/);
  assert.match(rulesContent, /'system'/);
});

test('AppContext subcollection list queries enforce where(userId == user.uid) to satisfy allow list rules', () => {
  const appCtx = fs.readFileSync('src/context/AppContext.tsx', 'utf8');
  assert.match(appCtx, /query\(collection\(db,\s*colPath\),\s*where\('userId',\s*'==',\s*user\.uid\)\)/);
});

test('Dirty Dozen payload guards reject poisoned IDs and invalid inputs', () => {
  assert.equal(isValidId('bad..id!'), false);
  assert.equal(isValidId('a'.repeat(129)), false);
  assert.equal(isValidId('p11_laws_motion'), true);

  assert.ok(validateTaskInput({ chapterId: '', chapterName: '', estimatedMinutes: 60, date: '2026-12-02' }));
  assert.ok(validateTaskInput({ chapterId: 'c1', chapterName: 'Ch', estimatedMinutes: 2000, date: '2026-12-02' }));

  assert.ok(
    validateTestInput({
      testName: 'Mock 1',
      maxMarks: 720,
      marksObtained: 750,
      correctAnswers: 180,
      incorrectAnswers: 0,
      unattempted: 0,
    })
  );

  assert.ok(validateMistakeInput({ chapterId: 'c1', topicOrQuestion: '   ' }));
  assert.ok(
    validateResourceInput({
      chapterId: 'c1',
      title: 'Notes',
      type: 'link',
      url: '',
      content: '',
      fileName: '',
    })
  );

  const sanitized = sanitizeUserProfileForSave({
    uid: 'u1',
    fullName: 'A'.repeat(150),
    displayName: 'A'.repeat(150),
    email: 'a@b.com',
    photoURL: '',
    age: 18,
    phone: '',
    prepClass: 'Class 12',
    prepStartDate: 'invalid',
    targetYear: 2099,
    dailyStudyGoalHours: 40,
    weeklyStudyGoalHours: 500,
    preferredSessionMinutes: 999,
    dailyAvailableHours: 25,
    pomodoroFocusMinutes: 50,
    pomodoroShortBreakMinutes: 10,
    pomodoroLongBreakMinutes: 25,
    revisionIntervals: Array.from({ length: 50 }, (_, i) => i + 1),
    theme: 'system',
    notificationsEnabled: true,
    profileCompleted: true,
  });
  assert.equal(sanitized.fullName.length, 120);
  assert.equal(sanitized.displayName.length, 100);
  assert.equal(sanitized.revisionIntervals.length, 10);
  assert.equal(sanitized.dailyStudyGoalHours, 18);
  assert.equal(sanitized.dailyAvailableHours, 20);
  assert.equal(sanitized.targetYear, 2035);
  assert.equal(sanitized.theme, 'system');
});
