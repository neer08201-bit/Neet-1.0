import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './components/WelcomeScreen';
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
  const { mode, loading } = useApp();
  const [activePage, setActivePage] = useState<NavPage>('home');
  const [syllabusClass, setSyllabusClass] = useState<ClassLevel>('11');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [focusChapter, setFocusChapter] = useState<ChapterRecord | null>(null);

  if (loading && mode === 'firebase') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#0F2744] dark:border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Syncing your NEET Compass workspace...
          </p>
        </div>
      </div>
    );
  }

  if (mode === 'unselected') {
    return <WelcomeScreen />;
  }

  const handleOpenClassSyllabus = (level: ClassLevel) => {
    setSyllabusClass(level);
    setSelectedChapterId(null);
    setActivePage('syllabus');
  };

  const handleOpenChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    setActivePage('syllabus');
  };

  const handleStartFocusForChapter = (chapter: ChapterRecord) => {
    setFocusChapter(chapter);
    setActivePage('focus');
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={(page) => {
        if (page !== 'syllabus') setSelectedChapterId(null);
        setActivePage(page);
      }}
    >
      {activePage === 'home' && (
        <HomeDashboard
          onNavigate={setActivePage}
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
        <ProgressView onNavigate={setActivePage} onOpenChapter={handleOpenChapter} />
      )}
      {activePage === 'planner' && <PlannerView />}
      {activePage === 'tests' && <TestsView />}
      {activePage === 'mistakes' && <MistakesView />}
      {activePage === 'revision' && <RevisionView />}
      {activePage === 'resources' && <ResourcesView />}
      {activePage === 'settings' && <SettingsView />}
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
