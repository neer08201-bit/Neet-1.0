import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createAppHistoryEntry,
  isAppHistoryEntry,
  navigationRouteFromUrl,
  navigationUrlForRoute,
  sameNavigationRoute,
} from './navigationHistory';
import { NavPage } from '../types/neet';

const pages: NavPage[] = [
  'home', 'syllabus', 'my-day', 'focus', 'progress', 'planner', 'tests', 'mistakes',
  'revision', 'flashcards', 'bookmarks', 'exam-sim', 'resources', 'settings', 'profile',
  'privacy', 'help',
];

const baseRoute = {
  page: 'home' as const,
  editingProfile: false,
  syllabusClass: '11' as const,
  selectedChapterId: null,
  focusChapter: null,
};

test('route parsing accepts valid pages and rejects unknown page values', () => {
  assert.equal(navigationRouteFromUrl('https://app.test/?page=flashcards', pages).page, 'flashcards');
  assert.equal(navigationRouteFromUrl('https://app.test/?page=unknown', pages).page, 'home');
});

test('route parsing restores syllabus subsection and edit-profile state', () => {
  const chapterRoute = navigationRouteFromUrl(
    'https://app.test/?page=syllabus&chapter=cell-division&class=12',
    pages
  );
  assert.equal(chapterRoute.page, 'syllabus');
  assert.equal(chapterRoute.selectedChapterId, 'cell-division');
  assert.equal(chapterRoute.syllabusClass, '12');

  const editRoute = navigationRouteFromUrl('https://app.test/?page=profile&edit=1', pages);
  assert.equal(editRoute.editingProfile, true);
});

test('URL updates preserve unrelated query parameters and remove stale route details', () => {
  const syllabusRoute = {
    ...baseRoute,
    page: 'syllabus' as const,
    syllabusClass: '12' as const,
    selectedChapterId: 'genetics',
  };
  assert.equal(
    navigationUrlForRoute('https://app.test/Neet-1.0/?autostart=1#overview', syllabusRoute),
    '/Neet-1.0/?autostart=1&page=syllabus&chapter=genetics&class=12#overview'
  );
  assert.equal(
    navigationUrlForRoute('https://app.test/Neet-1.0/?page=syllabus&chapter=genetics&class=12', baseRoute),
    '/Neet-1.0/'
  );
});

test('history entries are identifiable and equivalent routes are not duplicated', () => {
  assert.equal(isAppHistoryEntry(createAppHistoryEntry(baseRoute)), true);
  assert.equal(isAppHistoryEntry({ route: baseRoute }), false);
  assert.equal(sameNavigationRoute(baseRoute, { ...baseRoute }), true);
  assert.equal(sameNavigationRoute(baseRoute, { ...baseRoute, page: 'settings' }), false);
});
