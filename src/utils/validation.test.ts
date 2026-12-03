import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBackupPayload,
  validateBookmarkInput,
  validateFlashcardInput,
} from './validation';

test('validateFlashcardInput and validateBookmarkInput validate required fields', () => {
  assert.equal(
    validateFlashcardInput({ chapterId: '', question: 'Question?', answer: 'Answer' }),
    'Please select a chapter for this flashcard.'
  );
  assert.equal(
    validateFlashcardInput({ chapterId: 'c1', question: 'ab', answer: 'Answer' }),
    'Please enter a flashcard question or prompt (at least 3 characters).'
  );
  assert.equal(
    validateFlashcardInput({ chapterId: 'c1', question: 'Valid Q?', answer: '' }),
    'Please enter the answer side for this flashcard.'
  );
  assert.equal(
    validateFlashcardInput({ chapterId: 'c1', question: 'Valid Q?', answer: 'Valid A' }),
    null
  );

  assert.equal(
    validateBookmarkInput({ chapterId: '', questionText: 'Test question?' }),
    'Please select a chapter for this bookmark.'
  );
  assert.equal(
    validateBookmarkInput({ chapterId: 'c1', questionText: 'hi' }),
    'Please enter the bookmarked question text.'
  );
  assert.equal(
    validateBookmarkInput({ chapterId: 'c1', questionText: 'Which organelle has 70S ribosomes?' }),
    null
  );
});

test('validateBackupPayload rejects malformed backups and summarizes valid v3 JSON backups', () => {
  assert.throws(() => validateBackupPayload('{bad json'), /not valid JSON/i);
  assert.throws(() => validateBackupPayload(JSON.stringify({ data: {} })), /missing student profile/i);
  assert.throws(
    () =>
      validateBackupPayload(
        JSON.stringify({ data: { profile: { uid: 'u1' }, chapters: [] } })
      ),
    /cannot be empty/i
  );

  const preview = validateBackupPayload(
    JSON.stringify({
      app: 'NEET TRACKER',
      version: 3,
      exportedAt: '2026-05-01T12:00:00Z',
      data: {
        profile: { uid: 'u1', displayName: 'Aarav' },
        chapters: [{ id: 'ch1' }, { id: 'ch2' }],
        tasks: [{ id: 't1' }],
        sessions: [],
        revisions: [{ id: 'r1' }],
        tests: [{ id: 'te1' }],
        mistakes: [],
        resources: [{ id: 'res1' }],
      },
      extras: {
        flashcards: [{ id: 'fc1' }, { id: 'fc2' }, { id: 'fc3' }],
        bookmarks: [{ id: 'bm1' }],
        examAttempts: [{ id: 'ea1' }],
      },
    })
  );

  assert.equal(preview.appLabel, 'NEET TRACKER');
  assert.equal(preview.chaptersCount, 2);
  assert.equal(preview.tasksCount, 1);
  assert.equal(preview.flashcardsCount, 3);
  assert.equal(preview.bookmarksCount, 1);
  assert.equal(preview.examAttemptsCount, 1);
});
