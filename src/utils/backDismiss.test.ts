import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dismissBackDismissables, registerBackDismiss } from './backDismiss';
import { createAppHistoryEntry } from './navigationHistory';

const homeRoute = {
  page: 'home' as const,
  editingProfile: false,
  syllabusClass: '11' as const,
  selectedChapterId: null,
  focusChapter: null,
};

function withFakeWindow(run: (counters: { pushes: number; backs: number }) => void): void {
  const counters = { pushes: 0, backs: 0 };
  const history = {
    state: createAppHistoryEntry(homeRoute) as unknown,
    pushState(data: unknown) {
      counters.pushes += 1;
      this.state = data;
    },
    back() {
      counters.backs += 1;
    },
  };
  const fakeWindow = {
    history,
    location: { href: 'https://app.test/' },
  } as unknown as Window;
  Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });

  try {
    run(counters);
  } finally {
    delete (globalThis as { window?: Window }).window;
  }
}

test('multiple open overlays share one guard and Back dismisses them newest-first', () => {
  withFakeWindow((counters) => {
    const closed: string[] = [];
    const unregisterFirst = registerBackDismiss(() => closed.push('first'));
    const unregisterSecond = registerBackDismiss(() => closed.push('second'));
    assert.equal(counters.pushes, 1);
    assert.equal(dismissBackDismissables(), true);
    assert.deepEqual(closed, ['second', 'first']);
    assert.equal(counters.backs, 0);
    unregisterSecond();
    unregisterFirst();
    assert.equal(dismissBackDismissables(), false);
  });
});

test('manually closing the last overlay removes its guard with one Back step', () => {
  withFakeWindow((counters) => {
    const unregister = registerBackDismiss(() => undefined);
    unregister();
    assert.equal(counters.backs, 1);
  });
});
