import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { BookOpen, Box, LogOut, ShieldCheck, Timer, Trophy } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { Bio3DViewer } from './components/Bio3DViewer.tsx';
import { QuizArena } from './components/QuizArena.tsx';
import { RankingsBoard } from './components/RankingsBoard.tsx';
import { StudyHub } from './components/StudyHub.tsx';
import { auth } from './firebase.ts';
import { DEFAULT_APP_SETTINGS, fetchAppSettings } from './services/adminService.ts';
import { loadSessionProfile, logoutStudent } from './services/authService.ts';
import type { AppSettings, Bio3DModelId, ScienceSection, StudentProfile } from './types.ts';

type StudioTab = 'study' | 'bio3d' | 'quiz' | 'rankings' | 'admin';

class StudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-center">
            <h1 className="font-display text-lg font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="text-xs text-slate-600 break-words">
              {this.state.message || 'An unexpected application error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [activeTab, setActiveTab] = useState<StudioTab>('study');

  const [selectedBioModelId, setSelectedBioModelId] = useState<Bio3DModelId>('animal_cell');
  const [quizInitSection, setQuizInitSection] = useState<ScienceSection>('biology');
  const [quizInitTopicId, setQuizInitTopicId] = useState<string>('all');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setStudent(null);
        setAppSettings(DEFAULT_APP_SETTINGS);
        setAuthReady(true);
        return;
      }
      try {
        const [profile, loadedSettings] = await Promise.all([
          loadSessionProfile(firebaseUser),
          fetchAppSettings().catch(() => DEFAULT_APP_SETTINGS),
        ]);
        setStudent(profile);
        setAppSettings(loadedSettings);
      } catch {
        setStudent(null);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-bold text-slate-900">Cambridge 5129 Studio</p>
          <p className="text-xs text-slate-500">Restoring your session...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <StudioErrorBoundary>
        <AuthGate
          onAuthenticated={(profile) => {
            setStudent(profile);
            setActiveTab(profile.role === 'teacher' ? 'admin' : 'study');
            void fetchAppSettings()
              .then((s) => setAppSettings(s))
              .catch(() => setAppSettings(DEFAULT_APP_SETTINGS));
          }}
        />
      </StudioErrorBoundary>
    );
  }

  const isTeacher = student.role === 'teacher';

  const handleOpen3DModel = (modelId: Bio3DModelId) => {
    setSelectedBioModelId(modelId);
    setActiveTab('bio3d');
  };

  const handleLaunchQuiz = (section: ScienceSection, topicId: string) => {
    setQuizInitSection(section);
    setQuizInitTopicId(topicId);
    setActiveTab('quiz');
  };

  const handleSignOut = async () => {
    await logoutStudent();
    setStudent(null);
    setActiveTab('study');
  };

  const navItems: { id: StudioTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'study', label: 'Study Hub', icon: BookOpen },
    { id: 'bio3d', label: '3D Biology', icon: Box },
    { id: 'quiz', label: 'Quiz Arena', icon: Timer },
    { id: 'rankings', label: 'Rankings', icon: Trophy },
    ...(isTeacher ? [{ id: 'admin' as StudioTab, label: 'Teacher Admin', icon: ShieldCheck }] : []),
  ];

  return (
    <StudioErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cambridge 5129 Studio
            </button>

            {/* Zone 2: Navigation Links */}
            <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Account Action */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden md:inline text-xs font-medium text-slate-600 whitespace-nowrap">
                {student.name} · {isTeacher ? 'Teacher Admin' : student.className}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          {activeTab === 'study' && (
            <StudyHub
              appSettings={appSettings}
              isTeacher={isTeacher}
              onOpen3DModel={handleOpen3DModel}
              onLaunchQuiz={handleLaunchQuiz}
            />
          )}

          {activeTab === 'bio3d' && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <Bio3DViewer
                key={selectedBioModelId}
                initialModelId={selectedBioModelId}
              />
            </div>
          )}

          {activeTab === 'quiz' && (
            <QuizArena
              student={student}
              appSettings={appSettings}
              initialSection={quizInitSection}
              initialTopicId={quizInitTopicId}
              onOpenRankings={() => setActiveTab('rankings')}
            />
          )}

          {activeTab === 'rankings' && (
            <RankingsBoard currentStudent={student} appSettings={appSettings} />
          )}

          {activeTab === 'admin' && isTeacher && (
            <AdminPanel
              teacher={student}
              settings={appSettings}
              onSettingsUpdated={(next) => setAppSettings(next)}
            />
          )}
        </main>
      </div>
    </StudioErrorBoundary>
  );
}
