import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeHttpUrl,
  isSafePhotoUrl,
  sanitizeResourceForSave,
  sanitizeUserProfileForSave,
  validateSignInInput,
  validateSignUpInput,
  validateStudentProfileInput,
} from './validation';

test('validateSignUpInput validates name, email, password strength, and confirmation', () => {
  assert.ok(
    validateSignUpInput({
      fullName: 'A',
      email: 'student@example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
    })
  );
  assert.ok(
    validateSignUpInput({
      fullName: 'Ananya Verma',
      email: 'not-an-email',
      password: 'Password1',
      confirmPassword: 'Password1',
    })
  );
  assert.ok(
    validateSignUpInput({
      fullName: 'Ananya Verma',
      email: 'ananya@example.com',
      password: 'short',
      confirmPassword: 'short',
    })
  );
  assert.ok(
    validateSignUpInput({
      fullName: 'Ananya Verma',
      email: 'ananya@example.com',
      password: 'onlyletters',
      confirmPassword: 'onlyletters',
    })
  );
  assert.ok(
    validateSignUpInput({
      fullName: 'Ananya Verma',
      email: 'ananya@example.com',
      password: 'Password1',
      confirmPassword: 'Password2',
    })
  );
  assert.equal(
    validateSignUpInput({
      fullName: 'Ananya Verma',
      email: 'ananya@example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
    }),
    null
  );
});

test('validateSignInInput checks email and non-empty password', () => {
  assert.ok(validateSignInInput({ email: 'bad', password: 'secret' }));
  assert.ok(validateSignInInput({ email: 'a@b.com', password: '' }));
  assert.equal(validateSignInInput({ email: 'a@b.com', password: 'secret' }), null);
});

test('validateStudentProfileInput enforces valid ranges and optional fields', () => {
  assert.equal(
    validateStudentProfileInput({
      fullName: 'Rohan Mehta',
      displayName: 'Rohan',
      email: 'rohan@example.com',
      age: '',
      phone: '',
      prepClass: 'Class 12',
      targetYear: 2027,
      prepStartDate: '2026-06-01',
      dailyStudyGoalHours: 8,
      weeklyStudyGoalHours: 54,
      preferredSessionMinutes: 50,
      dailyAvailableHours: '9',
    }),
    null
  );

  assert.ok(
    validateStudentProfileInput({
      fullName: 'Rohan Mehta',
      displayName: 'Rohan',
      email: 'rohan@example.com',
      age: '8',
      phone: '',
      prepClass: 'Dropper',
      targetYear: 2027,
      prepStartDate: '2026-06-01',
      dailyStudyGoalHours: 8,
      weeklyStudyGoalHours: 54,
      preferredSessionMinutes: 50,
      dailyAvailableHours: '',
    })
  );
});

test('isSafeHttpUrl and sanitizeResourceForSave block javascript: scheme', () => {
  assert.equal(isSafeHttpUrl('https://ncert.nic.in/textbook.php'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
  assert.equal(isSafePhotoUrl('javascript:alert(1)'), false);

  const clean = sanitizeResourceForSave({
    id: 'r1',
    userId: 'u1',
    classLevel: '11',
    subject: 'Physics',
    chapterId: 'p1',
    chapterName: 'Units',
    type: 'link',
    title: 'Bad link',
    content: '',
    url: 'javascript:alert(1)',
    fileName: '',
  });
  assert.equal(clean.url, '');
});

test('sanitizeUserProfileForSave preserves system theme and profileCompleted', () => {
  const clean = sanitizeUserProfileForSave({
    uid: 'u1',
    fullName: 'Priya Nair',
    displayName: 'Priya',
    email: 'priya@example.com',
    photoURL: '',
    age: 17,
    phone: '+91 9876543210',
    prepClass: 'Class 12',
    prepStartDate: '2026-05-01',
    targetYear: 2027,
    dailyStudyGoalHours: 8,
    weeklyStudyGoalHours: 52,
    preferredSessionMinutes: 50,
    dailyAvailableHours: 9,
    pomodoroFocusMinutes: 50,
    pomodoroShortBreakMinutes: 10,
    pomodoroLongBreakMinutes: 25,
    revisionIntervals: [1, 3, 7],
    theme: 'system',
    notificationsEnabled: true,
    profileCompleted: true,
  });
  assert.equal(clean.theme, 'system');
  assert.equal(clean.prepClass, 'Class 12');
  assert.equal(clean.profileCompleted, true);
});
