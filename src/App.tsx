import React, { useState } from 'react';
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
import { SettingsView } from './components/SettingsView';
import { ChapterRecord, ClassLevel, NavPage } from './types/neet';

function WorkspaceRouter() {
  const { mode, loading, needsProfileSetup } = useApp();
  const [activePage, setActivePage] = useState<NavPage>('home');
  const [editingProfile, setEditingProfile] = useState(false);
  const [syllabusClass, setSyllabusClass] = useState<ClassLevel>('11');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [focusChapter, setFocusChapter] = useState<ChapterRecord | null>(null);

  if (loading && mode === 'firebase') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB] dark:bg-[#0B1526]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#23395B] dark:border-[#7CC09D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#788397] dark:text-[#93A4BC]">
            Syncing your NEET Compass workspace...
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
      {activePage === 'tests' && <TestsView />}
      {activePage === 'mistakes' && <MistakesView />}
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
