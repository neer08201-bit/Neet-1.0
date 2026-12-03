import { ChapterRecord, ClassLevel, NavPage } from '../types/neet';

export interface NavigationRoute {
  page: NavPage;
  editingProfile: boolean;
  syllabusClass: ClassLevel;
  selectedChapterId: string | null;
  focusChapter: ChapterRecord | null;
}

export interface AppHistoryEntry {
  __neetTrackerNavigation: true;
  route: NavigationRoute;
  overlayGuard?: true;
}

export function createAppHistoryEntry(
  route: NavigationRoute,
  overlayGuard = false
): AppHistoryEntry {
  return {
    __neetTrackerNavigation: true,
    route,
    ...(overlayGuard ? { overlayGuard: true as const } : {}),
  };
}

export function isAppHistoryEntry(value: unknown): value is AppHistoryEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<AppHistoryEntry>;
  return Boolean(
    entry.__neetTrackerNavigation === true &&
      entry.route &&
      typeof entry.route === 'object' &&
      typeof entry.route.page === 'string'
  );
}

export function sameNavigationRoute(a: NavigationRoute, b: NavigationRoute): boolean {
  return (
    a.page === b.page &&
    a.editingProfile === b.editingProfile &&
    a.syllabusClass === b.syllabusClass &&
    a.selectedChapterId === b.selectedChapterId &&
    (a.focusChapter?.id || null) === (b.focusChapter?.id || null)
  );
}

export function navigationRouteFromUrl(
  currentUrl: string,
  validPages: readonly NavPage[]
): NavigationRoute {
  const url = new URL(currentUrl, 'https://neet-tracker.invalid');
  const pageParam = url.searchParams.get('page') as NavPage | null;
  const page = pageParam && validPages.includes(pageParam) ? pageParam : 'home';
  const classParam = url.searchParams.get('class');

  return {
    page,
    editingProfile: page === 'profile' && url.searchParams.get('edit') === '1',
    syllabusClass: classParam === '12' ? '12' : '11',
    selectedChapterId: page === 'syllabus' ? url.searchParams.get('chapter') : null,
    focusChapter: null,
  };
}

export function navigationUrlForRoute(currentUrl: string, route: NavigationRoute): string {
  const url = new URL(currentUrl, 'https://neet-tracker.invalid');
  if (route.page === 'home') url.searchParams.delete('page');
  else url.searchParams.set('page', route.page);

  if (route.page === 'syllabus') {
    if (route.selectedChapterId) url.searchParams.set('chapter', route.selectedChapterId);
    else url.searchParams.delete('chapter');
    url.searchParams.set('class', route.syllabusClass);
  } else {
    url.searchParams.delete('chapter');
    url.searchParams.delete('class');
  }

  if (route.page === 'profile' && route.editingProfile) url.searchParams.set('edit', '1');
  else url.searchParams.delete('edit');

  return `${url.pathname}${url.search}${url.hash}`;
}

export function resetPageScroll(container: HTMLElement | null = null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  const root = container || document.querySelector<HTMLElement>('main');
  if (!root) return;
  root.scrollTop = 0;
  root.querySelectorAll<HTMLElement>('*').forEach((element) => {
    const overflowY = window.getComputedStyle(element).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      element.scrollTop = 0;
    }
  });
}
