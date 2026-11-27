import { useState } from 'react';
import { BookOpen, Box, LogOut, Timer, Trophy } from 'lucide-react';
import { AuthGate } from './components/AuthGate.tsx';
import { Bio3DViewer } from './components/Bio3DViewer.tsx';
import { QuizArena } from './components/QuizArena.tsx';
import { RankingsBoard } from './components/RankingsBoard.tsx';
import { StudyHub } from './components/StudyHub.tsx';
import type { Bio3DModelId, ScienceSection, StudentProfile } from './types.ts';

type StudioTab = 'study' | 'bio3d' | 'quiz' | 'rankings';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>('study');

  const [selectedBioModelId, setSelectedBioModelId] = useState<Bio3DModelId>('animal_cell');
  const [quizInitSection, setQuizInitSection] = useState<ScienceSection>('biology');
  const [quizInitTopicId, setQuizInitTopicId] = useState<string>('all');

  if (!token || !student) {
    return (
      <AuthGate
        onAuthenticated={(newToken, profile) => {
          setToken(newToken);
          setStudent(profile);
          setActiveTab('study');
        }}
      />
    );
  }

  const handleOpen3DModel = (modelId: Bio3DModelId) => {
    setSelectedBioModelId(modelId);
    setActiveTab('bio3d');
  };

  const handleLaunchQuiz = (section: ScienceSection, topicId: string) => {
    setQuizInitSection(section);
    setQuizInitTopicId(topicId);
    setActiveTab('quiz');
  };

  const handleSignOut = () => {
    setToken(null);
    setStudent(null);
  };

  const navItems: { id: StudioTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'study', label: 'Study Hub', icon: BookOpen },
    { id: 'bio3d', label: '3D Biology', icon: Box },
    { id: 'quiz', label: 'Quiz Arena', icon: Timer },
    { id: 'rankings', label: 'Rankings', icon: Trophy },
  ];

  return (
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

          {/* Zone 3: Student Account Action */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-medium text-slate-600 whitespace-nowrap">
              {student.name} · {student.className}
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
            token={token}
            initialSection={quizInitSection}
            initialTopicId={quizInitTopicId}
            onOpenRankings={() => setActiveTab('rankings')}
          />
        )}

        {activeTab === 'rankings' && (
          <RankingsBoard currentStudent={student} />
        )}
      </main>
    </div>
  );
}
