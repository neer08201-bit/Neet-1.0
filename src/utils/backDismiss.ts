import { AppHistoryEntry, isAppHistoryEntry } from './navigationHistory';

type BackDismissEntry = {
  active: boolean;
  dismiss: () => void;
};

const entries: BackDismissEntry[] = [];

function activeEntries(): BackDismissEntry[] {
  return entries.filter((entry) => entry.active);
}

function removeEntry(entry: BackDismissEntry): void {
  const index = entries.indexOf(entry);
  if (index >= 0) entries.splice(index, 1);
}

function hasOverlayGuard(state: unknown): state is AppHistoryEntry {
  return isAppHistoryEntry(state) && state.overlayGuard === true;
}

export function registerBackDismiss(dismiss: () => void): () => void {
  const entry: BackDismissEntry = { active: true, dismiss };
  const wasEmpty = activeEntries().length === 0;
  entries.push(entry);

  if (wasEmpty && typeof window !== 'undefined') {
    const currentState = window.history.state;
    if (isAppHistoryEntry(currentState) && !currentState.overlayGuard) {
      window.history.pushState(
        { ...currentState, overlayGuard: true },
        '',
        window.location.href
      );
    }
  }

  return () => {
    if (!entry.active) return;
    entry.active = false;
    removeEntry(entry);
    if (activeEntries().length === 0 && typeof window !== 'undefined' && hasOverlayGuard(window.history.state)) {
      window.history.back();
    }
  };
}

/** Closes all transient UI while preserving the current route for an upcoming route change. */
export function dismissBackDismissables(): boolean {
  const openEntries = activeEntries();
  if (openEntries.length === 0) return false;

  openEntries.forEach((entry) => {
    entry.active = false;
    removeEntry(entry);
  });
  openEntries.reverse().forEach((entry) => {
    try {
      entry.dismiss();
    } catch {
      // One faulty overlay must not prevent the remaining overlays from closing.
    }
  });
  return true;
}
