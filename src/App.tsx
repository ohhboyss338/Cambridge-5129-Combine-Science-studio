import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { BookOpen, Box, Lock, LogOut, MessageCircle, ShieldCheck, Timer, Trophy } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { Bio3DViewer } from './components/Bio3DViewer.tsx';
import { FriendsChatHub } from './components/FriendsChatHub.tsx';
import { QuizArena } from './components/QuizArena.tsx';
import { RankingsBoard } from './components/RankingsBoard.tsx';
import { StudyHub } from './components/StudyHub.tsx';
import { auth, db } from './firebase.ts';
import { DEFAULT_APP_SETTINGS, fetchAppSettings } from './services/adminService.ts';
import { loadSessionProfile, logoutStudent, markTopicNotesRead } from './services/authService.ts';
import { subscribeMyFriendships, syncDirectoryProfile } from './services/friendsChatService.ts';
import type { AppSettings, Bio3DModelId, Friendship, ScienceSection, StudentProfile } from './types.ts';

type StudioTab = 'study' | 'bio3d' | 'quiz' | 'rankings' | 'friends' | 'admin';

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
        <div className="min-h-screen flex items-center justify-center p-6">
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
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [activeTab, setActiveTab] = useState<StudioTab>('study');

  const [selectedBioModelId, setSelectedBioModelId] = useState<Bio3DModelId>('animal_cell');
  const [studyInitSection, setStudyInitSection] = useState<ScienceSection>('biology');
  const [studyInitTopicId, setStudyInitTopicId] = useState<string>('bio-1');
  const [quizInitSection, setQuizInitSection] = useState<ScienceSection>('biology');
  const [quizInitTopicId, setQuizInitTopicId] = useState<string>('all');
  const [rankingInitScope, setRankingInitScope] = useState<'overall' | ScienceSection | 'topic'>('topic');
  const [rankingInitTopicId, setRankingInitTopicId] = useState<string>('bio-1');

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

  // Live subscription to Teacher Admin appSettings/global once authenticated
  useEffect(() => {
    if (!student) return;
    const unsub = onSnapshot(
      doc(db, 'appSettings', 'global'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const questionsPerQuiz = Math.max(10, Math.min(55, Number(d.questionsPerQuiz || 10)));
        const secondsPer10Questions = Math.max(
          60,
          Math.min(1200, Number(d.secondsPer10Questions || d.quizDurationSeconds || 300)),
        );
        setAppSettings({
          quizDurationSeconds: Math.max(60, Math.min(7200, Math.round((questionsPerQuiz / 10) * secondsPer10Questions))),
          questionsPerQuiz,
          secondsPer10Questions,
          requireNotesBeforeQuiz: d.requireNotesBeforeQuiz !== false,
          biologyEnabled: d.biologyEnabled !== false,
          chemistryEnabled: d.chemistryEnabled !== false,
          physicsEnabled: d.physicsEnabled !== false,
          quizzesEnabled: d.quizzesEnabled !== false,
          gamesEnabled: d.gamesEnabled !== false,
          studyHubEnabled: d.studyHubEnabled !== false,
          bio3dEnabled: d.bio3dEnabled !== false,
          allowRetry: d.allowRetry !== false,
          showRankings: d.showRankings !== false,
          announcement: typeof d.announcement === 'string' ? d.announcement : '',
          updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : undefined,
        });
      },
      () => {
        // Keep current settings if snapshot listener cannot attach
      },
    );
    return () => unsub();
  }, [student?.id]);

  // Sync non-PII friend directory entry & listen to friend requests/friendships
  useEffect(() => {
    if (!student) {
      setFriendships([]);
      return;
    }
    void syncDirectoryProfile(student).catch(() => {
      // Non-fatal if offline temporarily
    });
    const unsub = subscribeMyFriendships(
      student.id,
      (items) => setFriendships(items),
      () => {
        // Keep current friendships if listener errors
      },
    );
    return () => unsub();
  }, [student?.id, student?.name, student?.className]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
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

  const handleOpenStudyNotes = (section: ScienceSection, topicId: string) => {
    setStudyInitSection(section);
    setStudyInitTopicId(topicId);
    setActiveTab('study');
  };

  const handleMarkTopicRead = async (topicId: string) => {
    if (!student || student.role !== 'student') return;
    const current = student.readTopicIds || [];
    if (current.includes(topicId)) return;
    const optimisticallyMerged = Array.from(new Set([...current, topicId]));
    setStudent((prev) => (prev ? { ...prev, readTopicIds: optimisticallyMerged } : prev));
    try {
      const saved = await markTopicNotesRead(student.id, topicId);
      setStudent((prev) => (prev ? { ...prev, readTopicIds: saved } : prev));
    } catch {
      // Keep local unlock if network hiccups
    }
  };

  const handleSignOut = async () => {
    await logoutStudent();
    setStudent(null);
    setActiveTab('study');
  };

  const pendingFriendRequests = friendships.filter(
    (f) => f.status === 'pending' && f.requesterId !== student.id,
  ).length;

  const navItems: {
    id: StudioTab;
    label: string;
    mobileLabel: string;
    icon: typeof BookOpen;
    badge?: number;
  }[] = [
    { id: 'study', label: 'Study Hub', mobileLabel: 'Study', icon: BookOpen },
    { id: 'bio3d', label: '3D Biology', mobileLabel: '3D Bio', icon: Box },
    { id: 'quiz', label: 'Quiz Arena', mobileLabel: 'Quiz', icon: Timer },
    { id: 'rankings', label: 'Rankings', mobileLabel: 'Ranks', icon: Trophy },
    {
      id: 'friends',
      label: 'Friends & Chat',
      mobileLabel: 'Friends',
      icon: MessageCircle,
      badge: pendingFriendRequests > 0 ? pendingFriendRequests : undefined,
    },
    ...(isTeacher ? [{ id: 'admin' as StudioTab, label: 'Teacher Admin', mobileLabel: 'Admin', icon: ShieldCheck }] : []),
  ];

  const studyLocked = !isTeacher && !appSettings.studyHubEnabled;
  const bio3dLocked = !isTeacher && !appSettings.bio3dEnabled;

  return (
    <StudioErrorBoundary>
      <div className="min-h-screen text-slate-900 flex flex-col">
        {/* Top Tricolor Science Signature Accent */}
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-500" />

        {/* Top Navigation Bar */}
        <header className="md:sticky md:top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
            {/* Zone 1: Wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cambridge 5129 Studio
            </button>

            {/* Zone 2: Desktop Navigation Links */}
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 lg:gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? item.id === 'admin'
                          ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white shadow-sm'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold leading-none">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Account Action */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <span className="hidden lg:inline text-xs font-medium text-slate-600 whitespace-nowrap">
                {student.name} · {isTeacher ? 'Teacher Admin' : student.className}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 sm:px-3.5 py-2 md:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] md:min-h-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-24 md:pb-0">
          {activeTab === 'study' &&
            (studyLocked ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <Lock className="w-8 h-8 text-slate-400 mx-auto" />
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Study Hub Paused by Teacher
                  </h1>
                  <p className="text-sm text-slate-600">
                    Your Teacher Admin has temporarily paused access to Study Hub notes and mind maps.
                  </p>
                </div>
              </div>
            ) : (
              <StudyHub
                student={student}
                appSettings={appSettings}
                isTeacher={isTeacher}
                initialSection={studyInitSection}
                initialTopicId={studyInitTopicId}
                onMarkTopicRead={handleMarkTopicRead}
                onOpen3DModel={handleOpen3DModel}
                onLaunchQuiz={handleLaunchQuiz}
              />
            ))}

          {activeTab === 'bio3d' &&
            (bio3dLocked ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <Lock className="w-8 h-8 text-slate-400 mx-auto" />
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    3D Biology Models Paused by Teacher
                  </h1>
                  <p className="text-sm text-slate-600">
                    Your Teacher Admin has temporarily paused access to the 3D Biology viewer.
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <Bio3DViewer
                  key={selectedBioModelId}
                  initialModelId={selectedBioModelId}
                />
              </div>
            ))}

          {activeTab === 'quiz' && (
            <QuizArena
              student={student}
              appSettings={appSettings}
              initialSection={quizInitSection}
              initialTopicId={quizInitTopicId}
              onOpenStudyNotes={handleOpenStudyNotes}
              onOpenRankings={(scope, topic) => {
                if (scope) setRankingInitScope(scope);
                if (topic) setRankingInitTopicId(topic);
                setActiveTab('rankings');
              }}
            />
          )}

          {activeTab === 'rankings' && (
            <RankingsBoard
              currentStudent={student}
              appSettings={appSettings}
              initialScope={rankingInitScope}
              initialTopicId={rankingInitTopicId}
              onOpenAdminModeration={isTeacher ? () => setActiveTab('admin') : undefined}
            />
          )}

          {activeTab === 'friends' && (
            <FriendsChatHub
              student={student}
              friendships={friendships}
            />
          )}

          {activeTab === 'admin' && isTeacher && (
            <AdminPanel
              teacher={student}
              settings={appSettings}
              onSettingsUpdated={(next) => setAppSettings(next)}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Tab Bar: All primary tabs visible at once with no swiping */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className={`grid ${isTeacher ? 'grid-cols-6' : 'grid-cols-5'} max-w-lg mx-auto`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isAdminItem = item.id === 'admin';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative min-h-[58px] px-1 py-1.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? isAdminItem
                        ? 'text-indigo-800 bg-indigo-50/70'
                        : 'text-emerald-700 bg-emerald-50/70'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <span
                      className={`absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full ${
                        isAdminItem ? 'bg-indigo-700' : 'bg-emerald-600'
                      }`}
                    />
                  )}
                  <div className="relative">
                    <Icon className="w-5 h-5 shrink-0" />
                    {item.badge && (
                      <span className="absolute -top-1.5 -right-2 px-1 min-w-[16px] h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center leading-none">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] leading-tight font-semibold whitespace-nowrap truncate max-w-full">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </StudioErrorBoundary>
  );
}
