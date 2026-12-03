import React, { useEffect, useState } from 'react';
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

function WorkspaceRouter() {
  const { mode, loading, needsProfileSetup } = useApp();
  const [activePage, setActivePage] = useState<NavPage>(() => {
    const paramPage = new URLSearchParams(window.location.search).get('page') as NavPage | null;
    return paramPage && VALID_NAV_PAGES.includes(paramPage) ? paramPage : 'home';
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [syllabusClass, setSyllabusClass] = useState<ClassLevel>('11');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [focusChapter, setFocusChapter] = useState<ChapterRecord | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; page?: NavPage } | undefined;
      if (data?.type === 'NEET_NAVIGATE' && data.page && VALID_NAV_PAGES.includes(data.page)) {
        setEditingProfile(false);
        setActivePage(data.page);
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  if (loading && mode === 'firebase') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB] dark:bg-[#0B1526]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#23395B] dark:border-[#7CC09D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#788397] dark:text-[#93A4BC]">
            Syncing your NEET TRACKER workspace...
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
          setEditingProfile(false);
          setActivePage('home');
        }}
      />
    );
  }

  const handleNavigate = (page: NavPage, sectionId?: string) => {
    setEditingProfile(false);
    if (page !== 'syllabus') setSelectedChapterId(null);
    setActivePage(page);
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleOpenClassSyllabus = (level: ClassLevel) => {
    setEditingProfile(false);
    setSyllabusClass(level);
    setSelectedChapterId(null);
    setActivePage('syllabus');
  };

  const handleOpenChapter = (chapterId: string) => {
    setEditingProfile(false);
    setSelectedChapterId(chapterId);
    setActivePage('syllabus');
  };

  const handleStartFocusForChapter = (chapter: ChapterRecord) => {
    setEditingProfile(false);
    setFocusChapter(chapter);
    setActivePage('focus');
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      onEditProfile={() => {
        setActivePage('profile');
        setEditingProfile(true);
      }}
    >
      {activePage === 'home' && (
        <HomeDashboard
          onNavigate={handleNavigate}
          onOpenClassSyllabus={handleOpenClassSyllabus}
        />
      )}
      {activePage === 'syllabus' && (
        <SyllabusView
          initialClass={syllabusClass}
          selectedChapterId={selectedChapterId}
          onSelectChapterId={setSelectedChapterId}
          onStartFocusForChapter={handleStartFocusForChapter}
        />
      )}
      {activePage === 'my-day' && <MyDayView />}
      {activePage === 'focus' && <FocusTimerView preselectedChapter={focusChapter} />}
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
        <SettingsView
          onEditProfile={() => {
            setActivePage('profile');
            setEditingProfile(true);
          }}
        />
      )}
      {activePage === 'profile' &&
        (editingProfile ? (
          <ProfileSetupView
            mode="edit"
            onComplete={() => setEditingProfile(false)}
            onCancel={() => setEditingProfile(false)}
          />
        ) : (
          <ProfileView onEditProfile={() => setEditingProfile(true)} />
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
