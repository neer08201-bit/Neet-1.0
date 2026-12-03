import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ProfileSetupView } from './components/ProfileSetupView';
import { ProfileView } from './components/ProfileView';
import { HelpSupportView, PrivacyView } from './components/PrivacyHelpView';
import { AppShell } from './components/AppShell';
import { HomeDashboard } from './components/HomeDashboard';
import { SyllabusView } from './components/SyllabusView';
import { MyDayView } from './components/MyDayView';
import { FocusTimerView } from './components/FocusTimerView';
import { ProgressView } from './components/ProgressView';
import { PlannerView } from './components/PlannerView';
import { TestsView } from './components/TestsView';
import { MistakesView } from './components/MistakesView';
import { RevisionView } from './components/RevisionView';
import { ResourcesView } from './components/ResourcesView';
import { FlashcardsView } from './components/FlashcardsView';
import { BookmarksView } from './components/BookmarksView';
import { ExamSimulatorView } from './components/ExamSimulatorView';
import { SettingsView } from './components/SettingsView';
import { ChapterRecord, ClassLevel, NavPage } from './types/neet';
import { dismissBackDismissables } from './utils/backDismiss';
import {
  createAppHistoryEntry,
  isAppHistoryEntry,
  NavigationRoute,
  navigationRouteFromUrl,
  navigationUrlForRoute,
  resetPageScroll,
  sameNavigationRoute,
} from './utils/navigationHistory';

const VALID_NAV_PAGES: NavPage[] = [
  'home',
  'syllabus',
  'my-day',
  'focus',
  'progress',
  'planner',
  'revision',
  'flashcards',
  'exam-sim',
  'tests',
  'mistakes',
  'bookmarks',
  'resources',
  'settings',
  'profile',
  'privacy',
  'help',
];

function routeFromHistory(value: unknown): NavigationRoute | null {
  if (!isAppHistoryEntry(value) || !VALID_NAV_PAGES.includes(value.route.page)) return null;
  const candidate = value.route;
  return {
    page: candidate.page,
    editingProfile: candidate.page === 'profile' && Boolean(candidate.editingProfile),
    syllabusClass: candidate.syllabusClass === '12' ? '12' : '11',
    selectedChapterId: candidate.page === 'syllabus' ? candidate.selectedChapterId || null : null,
    focusChapter: candidate.focusChapter || null,
  };
}

function initialRoute(): NavigationRoute {
  const storedRoute = routeFromHistory(window.history.state);
  return storedRoute || navigationRouteFromUrl(window.location.href, VALID_NAV_PAGES);
}

function homeRoute(route: NavigationRoute): NavigationRoute {
  return {
    ...route,
    page: 'home',
    editingProfile: false,
    selectedChapterId: null,
    focusChapter: null,
  };
}

function WorkspaceRouter() {
  const { mode, loading, authReady, needsProfileSetup } = useApp();
  const [route, setRoute] = useState<NavigationRoute>(initialRoute);
  const routeRef = useRef(route);
  const historyInitializedRef = useRef(false);
  const sectionScrollTimerRef = useRef<number | null>(null);
  routeRef.current = route;

  const applyRoute = useCallback((next: NavigationRoute) => {
    routeRef.current = next;
    setRoute(next);
  }, []);

  const transitionRoute = useCallback((next: NavigationRoute, replace = false) => {
    dismissBackDismissables();
    const current = routeRef.current;
    const state = window.history.state;
    const overlayGuard = isAppHistoryEntry(state) && state.overlayGuard === true;

    if (sameNavigationRoute(current, next)) {
      if (overlayGuard) window.history.back();
      return false;
    }

    const url = navigationUrlForRoute(window.location.href, next);
    const nextState = createAppHistoryEntry(next);
    if (replace || overlayGuard) window.history.replaceState(nextState, '', url);
    else window.history.pushState(nextState, '', url);
    applyRoute(next);
    return true;
  }, [applyRoute]);

  const handleNavigate = useCallback((page: NavPage, sectionId?: string) => {
    const current = routeRef.current;
    const next: NavigationRoute = {
      ...current,
      page,
      editingProfile: false,
      selectedChapterId: page === 'syllabus' ? current.selectedChapterId : null,
      focusChapter: page === 'focus' ? current.focusChapter : null,
    };
    transitionRoute(next);

    if (sectionScrollTimerRef.current !== null) {
      window.clearTimeout(sectionScrollTimerRef.current);
      sectionScrollTimerRef.current = null;
    }
    if (sectionId) {
      sectionScrollTimerRef.current = window.setTimeout(() => {
        sectionScrollTimerRef.current = null;
        if (routeRef.current.page !== page) return;
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [transitionRoute]);

  const handleOpenClassSyllabus = useCallback((level: ClassLevel) => {
    transitionRoute({
      ...routeRef.current,
      page: 'syllabus',
      editingProfile: false,
      syllabusClass: level,
      selectedChapterId: null,
      focusChapter: null,
    });
  }, [transitionRoute]);

  const handleOpenChapter = useCallback((chapterId: string) => {
    transitionRoute({
      ...routeRef.current,
      page: 'syllabus',
      editingProfile: false,
      selectedChapterId: chapterId,
      focusChapter: null,
    });
  }, [transitionRoute]);

  const handleSelectChapterId = useCallback((chapterId: string | null) => {
    const current = routeRef.current;
    if (chapterId === null && current.selectedChapterId) {
      const state = routeFromHistory(window.history.state);
      if (state?.page === 'syllabus' && state.selectedChapterId === current.selectedChapterId) {
        window.history.back();
        return;
      }
    }
    transitionRoute({ ...current, page: 'syllabus', selectedChapterId: chapterId });
  }, [transitionRoute]);

  const handleStartFocusForChapter = useCallback((chapter: ChapterRecord) => {
    transitionRoute({
      ...routeRef.current,
      page: 'focus',
      editingProfile: false,
      selectedChapterId: null,
      focusChapter: chapter,
    });
  }, [transitionRoute]);

  const handleEditProfile = useCallback(() => {
    transitionRoute({
      ...routeRef.current,
      page: 'profile',
      editingProfile: true,
      selectedChapterId: null,
    });
  }, [transitionRoute]);

  const finishProfileEdit = useCallback(() => {
    transitionRoute({ ...routeRef.current, page: 'profile', editingProfile: false }, true);
  }, [transitionRoute]);

  useLayoutEffect(() => {
    if (historyInitializedRef.current) return;
    historyInitializedRef.current = true;

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    if (!routeFromHistory(window.history.state)) {
      const requested = routeRef.current;
      const home = homeRoute(requested);
      const homeUrl = navigationUrlForRoute(window.location.href, home);
      window.history.replaceState(createAppHistoryEntry(home), '', homeUrl);

      if (requested.page !== 'home') {
        if (requested.selectedChapterId) {
          const syllabusListRoute: NavigationRoute = {
            ...requested,
            page: 'syllabus',
            editingProfile: false,
            selectedChapterId: null,
          };
          window.history.pushState(
            createAppHistoryEntry(syllabusListRoute),
            '',
            navigationUrlForRoute(window.location.href, syllabusListRoute)
          );
        } else if (requested.editingProfile) {
          const profileRoute: NavigationRoute = {
            ...requested,
            page: 'profile',
            editingProfile: false,
            selectedChapterId: null,
          };
          window.history.pushState(
            createAppHistoryEntry(profileRoute),
            '',
            navigationUrlForRoute(window.location.href, profileRoute)
          );
        }
        window.history.pushState(
          createAppHistoryEntry(requested),
          '',
          navigationUrlForRoute(window.location.href, requested)
        );
      }
    } else {
      const restored = routeFromHistory(window.history.state);
      if (restored) applyRoute(restored);
    }

    const handlePopState = (event: PopStateEvent) => {
      if (dismissBackDismissables()) return;
      if (isAppHistoryEntry(event.state) && event.state.overlayGuard) {
        window.history.back();
        return;
      }
      const restored = routeFromHistory(event.state);
      if (restored) applyRoute(restored);
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.history.scrollRestoration = previousScrollRestoration;
      if (sectionScrollTimerRef.current !== null) {
        window.clearTimeout(sectionScrollTimerRef.current);
      }
    };
  }, [applyRoute]);

  useLayoutEffect(() => {
    resetPageScroll();
  }, [route.page, route.selectedChapterId, route.editingProfile, route.syllabusClass, route.focusChapter?.id]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; page?: NavPage } | undefined;
      if (data?.type === 'NEET_NAVIGATE' && data.page && VALID_NAV_PAGES.includes(data.page)) {
        transitionRoute({
          ...routeRef.current,
          page: data.page,
          editingProfile: false,
          selectedChapterId: data.page === 'syllabus' ? routeRef.current.selectedChapterId : null,
          focusChapter: data.page === 'focus' ? routeRef.current.focusChapter : null,
        });
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [transitionRoute]);

  const activePage = route.page;
  const editingProfile = route.editingProfile;

  if ((mode === 'unselected' && !authReady) || (loading && mode === 'firebase')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB] dark:bg-[#0B1526]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#23395B] dark:border-[#7CC09D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#788397] dark:text-[#93A4BC]">
            {mode === 'firebase' ? 'Syncing your NEET TRACKER workspace...' : 'Loading your NEET TRACKER workspace...'}
          </p>
        </div>
      </div>
    );
  }

  if (mode === 'unselected') {
    return <WelcomeScreen />;
  }

  if (needsProfileSetup) {
    return (
      <ProfileSetupView
        mode="onboarding"
        onComplete={() => {
          transitionRoute({ ...routeRef.current, page: 'home', editingProfile: false, selectedChapterId: null });
        }}
      />
    );
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      onEditProfile={handleEditProfile}
    >
      {activePage === 'home' && (
        <HomeDashboard
          onNavigate={handleNavigate}
          onOpenClassSyllabus={handleOpenClassSyllabus}
        />
      )}
      {activePage === 'syllabus' && (
        <SyllabusView
          initialClass={route.syllabusClass}
          selectedChapterId={route.selectedChapterId}
          onSelectChapterId={handleSelectChapterId}
          onStartFocusForChapter={handleStartFocusForChapter}
        />
      )}
      {activePage === 'my-day' && <MyDayView />}
      {activePage === 'focus' && <FocusTimerView preselectedChapter={route.focusChapter} />}
      {activePage === 'progress' && (
        <ProgressView onNavigate={handleNavigate} onOpenChapter={handleOpenChapter} />
      )}
      {activePage === 'planner' && <PlannerView />}
      {activePage === 'tests' && (
        <TestsView onOpenExamSimulator={() => handleNavigate('exam-sim')} />
      )}
      {activePage === 'mistakes' && <MistakesView />}
      {activePage === 'bookmarks' && <BookmarksView />}
      {activePage === 'flashcards' && <FlashcardsView />}
      {activePage === 'exam-sim' && <ExamSimulatorView />}
      {activePage === 'revision' && <RevisionView />}
      {activePage === 'resources' && <ResourcesView />}
      {activePage === 'settings' && (
        <SettingsView onEditProfile={handleEditProfile} />
      )}
      {activePage === 'profile' &&
        (editingProfile ? (
          <ProfileSetupView
            mode="edit"
            onComplete={finishProfileEdit}
            onCancel={finishProfileEdit}
          />
        ) : (
          <ProfileView onEditProfile={handleEditProfile} />
        ))}
      {activePage === 'privacy' && <PrivacyView onNavigate={handleNavigate} />}
      {activePage === 'help' && <HelpSupportView onNavigate={handleNavigate} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
