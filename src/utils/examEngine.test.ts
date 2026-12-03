import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getQuestionPaletteState,
  scoreExamSubmission,
  selectExamQuestions,
} from './examEngine';
import { NEET_PRACTICE_QUESTIONS } from '../data/examQuestions';

test('getQuestionPaletteState accurately maps all 4 palette states', () => {
  assert.equal(getQuestionPaletteState(undefined, false), 'unanswered');
  assert.equal(getQuestionPaletteState(-1, false), 'unanswered');
  assert.equal(getQuestionPaletteState(2, false), 'answered');
  assert.equal(getQuestionPaletteState(undefined, true), 'marked');
  assert.equal(getQuestionPaletteState(1, true), 'answered_marked');
});

test('selectExamQuestions handles quick15, subject45, and full_mock modes', () => {
  const quick = selectExamQuestions({ pool: NEET_PRACTICE_QUESTIONS, mode: 'quick15' });
  assert.equal(quick.length, 12);

  const physOnly = selectExamQuestions({
    pool: NEET_PRACTICE_QUESTIONS,
    mode: 'subject45',
    subjectFilter: 'Physics',
  });
  assert.ok(physOnly.length > 0);
  assert.ok(physOnly.every((q) => q.subject === 'Physics'));

  const bioOnly = selectExamQuestions({
    pool: NEET_PRACTICE_QUESTIONS,
    mode: 'subject45',
    subjectFilter: 'Biology',
  });
  assert.ok(bioOnly.length > 0);
  assert.ok(bioOnly.every((q) => q.subject === 'Botany' || q.subject === 'Zoology'));

  const full = selectExamQuestions({ pool: NEET_PRACTICE_QUESTIONS, mode: 'full_mock' });
  assert.equal(full.length, NEET_PRACTICE_QUESTIONS.length);
});

test('scoreExamSubmission enforces NEET +4/-1/0 marking scheme and subject breakdown', () => {
  const sample = NEET_PRACTICE_QUESTIONS.slice(0, 4);
  const customQuestions = [
    { ...sample[0], id: 'q1', subject: 'Physics' as const, correctIndex: 0 as const },
    { ...sample[1], id: 'q2', subject: 'Chemistry' as const, correctIndex: 1 as const },
    { ...sample[2], id: 'q3', subject: 'Botany' as const, correctIndex: 2 as const },
    { ...sample[3], id: 'q4', subject: 'Zoology' as const, correctIndex: 3 as const },
  ];

  // q1 correct (+4), q2 incorrect (-1), q3 unattempted (0), q4 correct (+4) => total 7 / 16
  const attempt = scoreExamSubmission({
    title: 'Sample Drill',
    mode: 'quick15',
    questions: customQuestions,
    answers: {
      q1: 0,
      q2: 0,
      q4: 3,
    },
    timeTakenSeconds: 240,
    date: '2026-05-01',
  });

  assert.equal(attempt.totalQuestions, 4);
  assert.equal(attempt.correctCount, 2);
  assert.equal(attempt.incorrectCount, 1);
  assert.equal(attempt.unattemptedCount, 1);
  assert.equal(attempt.score, 7);
  assert.equal(attempt.maxMarks, 16);
  assert.equal(attempt.accuracyPct, 67);
  assert.equal(attempt.avgSecondsPerQuestion, 60);

  assert.equal(attempt.subjectBreakdown.Physics.score, 4);
  assert.equal(attempt.subjectBreakdown.Chemistry.score, -1);
  assert.equal(attempt.subjectBreakdown.Biology.correct, 1);
  assert.equal(attempt.subjectBreakdown.Biology.unattempted, 1);
  assert.equal(attempt.subjectBreakdown.Biology.maxMarks, 8);
});
