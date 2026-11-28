import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Atom,
  CheckCircle2,
  Clock,
  Dna,
  Gamepad2,
  Play,
  RotateCcw,
  Send,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { SYLLABUS_TOPICS } from '../data/syllabus.ts';
import {
  buildRetryQuiz,
  startQuizSession,
  submitQuizSession,
} from '../services/quizService.ts';
import { DEFAULT_APP_SETTINGS } from '../services/adminService.ts';
import type {
  AppSettings,
  ClientQuizQuestion,
  GradedQuestionResult,
  QuestionFormat,
  ScienceSection,
  StudentAnswerValue,
  StudentProfile,
} from '../types.ts';
import { DiagramRenderer } from './DiagramRenderer.tsx';
import { ScienceGamesHub } from './ScienceGamesHub.tsx';

interface QuizArenaProps {
  student: StudentProfile;
  appSettings?: AppSettings;
  initialSection?: ScienceSection;
  initialTopicId?: string;
  onOpenRankings: () => void;
}

type FormatOption = 'mixed' | QuestionFormat;

interface QuizResultPayload {
  score: number;
  total: number;
  percentage: number;
  elapsedSeconds: number;
  isRetry: boolean;
  results: GradedQuestionResult[];
  wrongQuestionIds: string[];
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const FORMAT_LABELS: Record<FormatOption, string> = {
  mixed: 'All 4 Formats Mixed',
  mcq: 'Multiple Choice',
  fill: 'Fill in the Blank',
  matching: 'Matching Pairs',
  labelling: 'Diagram Labelling',
};

export const QuizArena: React.FC<QuizArenaProps> = ({
  student,
  appSettings = DEFAULT_APP_SETTINGS,
  initialSection = 'biology',
  initialTopicId = 'all',
  onOpenRankings,
}) => {
  const [section, setSection] = useState<ScienceSection>(initialSection);
  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [format, setFormat] = useState<FormatOption>('mixed');
  const [arenaMode, setArenaMode] = useState<'exam' | 'games'>('exam');

  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [questions, setQuestions] = useState<ClientQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, StudentAnswerValue>>({});
  const [activePin, setActivePin] = useState<number | null>(1);
  const [secondsLeft, setSecondsLeft] = useState(appSettings.quizDurationSeconds);
  const [activeDuration, setActiveDuration] = useState(appSettings.quizDurationSeconds);
  const [isRetry, setIsRetry] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultData, setResultData] = useState<QuizResultPayload | null>(null);

  const isTeacher = student.role === 'teacher';
  const isSectionDisabledForStudent =
    !isTeacher &&
    (!appSettings.quizzesEnabled ||
      (section === 'biology' && !appSettings.biologyEnabled) ||
      (section === 'chemistry' && !appSettings.chemistryEnabled) ||
      (section === 'physics' && !appSettings.physicsEnabled));

  const submittingRef = useRef(false);

  // Sync section/topic if launched from StudyHub
  useEffect(() => {
    if (phase === 'setup') {
      setSection(initialSection);
      setTopicId(initialTopicId);
    }
  }, [initialSection, initialTopicId]);

  const sectionTopics = useMemo(
    () => SYLLABUS_TOPICS.filter((t) => t.section === section),
    [section],
  );

  const handleChangeSection = (nextSection: ScienceSection) => {
    setSection(nextSection);
    setTopicId('all');
  };

  const submitQuiz = async () => {
    if (submittingRef.current || questions.length === 0) return;
    submittingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const elapsedSeconds = Math.max(1, activeDuration - secondsLeft);
      const data = await submitQuizSession({
        student,
        section,
        topicId,
        format,
        questionIds: questions.map((q) => q.id),
        answers,
        elapsedSeconds,
        isRetry,
      });
      setResultData(data);
      setPhase('results');
    } catch {
      setError('Unable to save your quiz score to Firestore. Please check your connection and try again.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  // Countdown timer during active quiz
  useEffect(() => {
    if (phase !== 'active') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (phase === 'active' && secondsLeft === 0 && !submittingRef.current) {
      submitQuiz();
    }
  }, [phase, secondsLeft]);

  const startQuiz = async () => {
    if (isSectionDisabledForStudent) {
      setError('This quiz section is currently paused by your teacher.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await startQuizSession({
        studentId: student.id,
        section,
        topicId,
        format,
        questionCount: appSettings.questionsPerQuiz,
        durationSeconds: appSettings.quizDurationSeconds,
      });
      setQuestions(data.questions || []);
      setCurrentIdx(0);
      setAnswers({});
      setActivePin(1);
      setActiveDuration(data.durationSeconds || appSettings.quizDurationSeconds);
      setSecondsLeft(data.durationSeconds || appSettings.quizDurationSeconds);
      setIsRetry(false);
      setResultData(null);
      setPhase('active');
    } catch {
      setError('Unable to load quiz questions. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const retryWrongQuestions = () => {
    if (!resultData || resultData.wrongQuestionIds.length === 0) return;
    setError('');
    const data = buildRetryQuiz(resultData.wrongQuestionIds, appSettings.quizDurationSeconds);
    if (data.questions.length === 0) {
      setError('No valid wrong questions found for retry.');
      return;
    }
    setQuestions(data.questions);
    setCurrentIdx(0);
    setAnswers({});
    setActivePin(1);
    setActiveDuration(data.durationSeconds || appSettings.quizDurationSeconds);
    setSecondsLeft(data.durationSeconds || appSettings.quizDurationSeconds);
    setIsRetry(true);
    setResultData(null);
    setPhase('active');
  };

  const isQuestionAnswered = (q: ClientQuizQuestion): boolean => {
    const val = answers[q.id];
    if (!val) return false;
    if (q.format === 'mcq' || q.format === 'fill') {
      return typeof val === 'string' && val.trim().length > 0;
    }
    if (q.format === 'matching' && typeof val === 'object') {
      const expectedCount = q.matchLeftItems?.length || 0;
      return Object.values(val).filter(Boolean).length === expectedCount;
    }
    if (q.format === 'labelling' && typeof val === 'object') {
      const expectedCount = q.diagram.pins?.length || 0;
      return Object.values(val).filter(Boolean).length === expectedCount;
    }
    return false;
  };

  if (phase === 'setup') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="border-b border-slate-200 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {arenaMode === 'exam' ? 'Timed Combined Science Quiz Arena' : 'Combined Science Quiz Games'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {arenaMode === 'exam'
                ? `${appSettings.questionsPerQuiz} randomized questions · ${formatTimer(appSettings.quizDurationSeconds)} timer · Non-repeating pool per student · Strictly single-section.`
                : '4 interactive syllabus games covering Biology, Chemistry, and Physics without mixing sections.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setArenaMode('exam')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                arenaMode === 'exam'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Timed Exam Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => setArenaMode('games')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                arenaMode === 'games'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Science Games (4)</span>
            </button>
          </div>
        </div>

        {appSettings.announcement && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900">
            <span className="font-semibold">Teacher Notice: </span>
            <span>{appSettings.announcement}</span>
          </div>
        )}

        {arenaMode === 'games' ? (
          <ScienceGamesHub
            student={student}
            appSettings={appSettings}
            section={section}
            onSectionChange={handleChangeSection}
          />
        ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
          {/* Step 1: Strictly Separated Section */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900">
              1. Choose Science Section (Never Mixed Across Sections)
            </label>
            <div className="grid sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'biology', title: 'Biology', sub: 'Topics 1–12', icon: Dna, activeCls: 'border-emerald-600 bg-emerald-50 text-emerald-900' },
                  { id: 'chemistry', title: 'Chemistry', sub: 'Topics 13–22', icon: Atom, activeCls: 'border-sky-600 bg-sky-50 text-sky-900' },
                  { id: 'physics', title: 'Physics', sub: 'Topics 23–27', icon: Zap, activeCls: 'border-indigo-600 bg-indigo-50 text-indigo-900' },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChangeSection(item.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                      active ? item.activeCls : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-display text-sm font-bold">{item.title}</p>
                      <p className="text-xs opacity-75">{item.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Topic Selection (within the chosen section only) */}
          <div className="space-y-2">
            <label htmlFor="quiz-topic-select" className="block text-sm font-semibold text-slate-900">
              2. Select Topic Scope (Within {section.charAt(0).toUpperCase() + section.slice(1)} Only)
            </label>
            <select
              id="quiz-topic-select"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="all">
                Mix All {section.charAt(0).toUpperCase() + section.slice(1)} Topics (15 Random Questions)
              </option>
              {sectionTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  Topic {t.number}: {t.title}
                </option>
              ))}
            </select>
          </div>

          {/* Step 3: Question Format */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900">
              3. Choose Question Format
            </label>
            <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {(Object.keys(FORMAT_LABELS) as FormatOption[]).map((fmt) => {
                const active = format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {FORMAT_LABELS[fmt]}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200">
            <div className="text-xs text-slate-500">
              Each student receives randomized, unseen questions and shuffled choices.
            </div>
            <button
              type="button"
              onClick={startQuiz}
              disabled={loading || isSectionDisabledForStudent}
              className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {isSectionDisabledForStudent
                  ? 'Quiz Paused by Teacher'
                  : loading
                    ? 'Preparing Quiz...'
                    : `Start ${appSettings.questionsPerQuiz}-Question Quiz (${formatTimer(appSettings.quizDurationSeconds)})`}
              </span>
            </button>
          </div>
        </div>
        )}
      </div>
    );
  }

  if (phase === 'active') {
    const q = questions[currentIdx];
    if (!q) return null;
    const answeredCount = questions.filter(isQuestionAnswered).length;
    const urgentTime = secondsLeft <= 60;

    const currentMapAnswer: Record<string, string> =
      answers[q.id] && typeof answers[q.id] === 'object'
        ? (answers[q.id] as Record<string, string>)
        : {};

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Quiz Top Status Header */}
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-display font-bold text-slate-900 capitalize">
              {section} Quiz
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-600 font-mono tabular-nums">
              Question {currentIdx + 1} / {questions.length}
            </span>
            {isRetry && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-amber-700 font-semibold">Second-Chance Retry</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {answeredCount}/{questions.length} answered
            </span>
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-bold tabular-nums ${
                urgentTime
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
          </div>
        </div>

        {/* Question Palette Strip */}
        <div className="flex flex-wrap gap-1.5">
          {questions.map((item, idx) => {
            const done = isQuestionAnswered(item);
            const current = idx === currentIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrentIdx(idx);
                  setActivePin(1);
                }}
                className={`w-9 h-9 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                  current
                    ? 'bg-slate-900 text-white border-slate-900'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Main Split Question Area: Visual Diagram Left + Interactive Prompt Right */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <DiagramRenderer
              diagram={q.diagram}
              activePinNumber={q.format === 'labelling' ? activePin : null}
              onSelectPin={(num) => setActivePin(num)}
              selectedPinLabels={q.format === 'labelling' ? currentMapAnswer : undefined}
            />
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{q.topicTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700">{FORMAT_LABELS[q.format]}</span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {q.prompt}
              </h2>
            </div>

            {/* Format 1: Multiple Choice */}
            {q.format === 'mcq' && q.options && (
              <div className="space-y-2.5">
                {q.options.map((opt, idx) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs font-bold mt-0.5 ${
                          selected ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Format 2: Fill in the Blank */}
            {q.format === 'fill' && (
              <div className="space-y-4">
                {q.blankSentence && (
                  <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed">
                    {q.blankSentence}
                  </p>
                )}
                <div>
                  <label htmlFor={`fill-${q.id}`} className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Type the missing term or value
                  </label>
                  <input
                    id={`fill-${q.id}`}
                    type="text"
                    value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Enter your answer..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
            )}

            {/* Format 3: Matching */}
            {q.format === 'matching' && q.matchLeftItems && q.matchRightItems && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Match each item on the left with its correct pair from the dropdown.
                </p>
                {q.matchLeftItems.map((leftItem) => (
                  <div
                    key={leftItem}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <p className="text-sm font-semibold text-slate-900">{leftItem}</p>
                    <select
                      value={currentMapAnswer[leftItem] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: { ...currentMapAnswer, [leftItem]: val },
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      <option value="">Select matching answer...</option>
                      {q.matchRightItems!.map((rightItem) => (
                        <option key={rightItem} value={rightItem}>
                          {rightItem}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {/* Format 4: Labelling */}
            {q.format === 'labelling' && q.diagram.pins && q.labelBank && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Click a numbered pin on the diagram or choose a label below for each pin.
                </p>
                {q.diagram.pins.map((pin) => {
                  const pinKey = String(pin.number);
                  const isActive = activePin === pin.number;
                  return (
                    <div
                      key={pin.number}
                      onClick={() => setActivePin(pin.number)}
                      className={`p-3 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center gap-3 cursor-pointer ${
                        isActive
                          ? 'border-amber-500 bg-amber-50/50'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-mono font-bold shrink-0">
                        {pin.number}
                      </span>
                      <select
                        value={currentMapAnswer[pinKey] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: { ...currentMapAnswer, [pinKey]: val },
                          }));
                        }}
                        className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      >
                        <option value="">Select label for Pin #{pin.number}...</option>
                        {q.labelBank!.map((lbl) => (
                          <option key={lbl} value={lbl}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Navigation Buttons: Previous, Next, and Submit */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setActivePin(1);
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-sm font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-2.5">
                {currentIdx < questions.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                      setActivePin(1);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={submitQuiz}
                  className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? 'Grading...' : 'Submit'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results & Corrections Screen
  if (!resultData) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
            {resultData.isRetry ? 'Second-Chance Practice Complete' : `${section} Quiz Graded`}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
            {resultData.score} / {resultData.total} ({resultData.percentage}%)
          </h1>
          <p className="text-sm text-slate-600">
            Completed in {formatTimer(resultData.elapsedSeconds)} ·{' '}
            {resultData.wrongQuestionIds.length === 0
              ? 'Perfect score — zero wrong answers!'
              : `${resultData.wrongQuestionIds.length} answer${resultData.wrongQuestionIds.length > 1 ? 's' : ''} need review below.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {resultData.wrongQuestionIds.length > 0 && (appSettings.allowRetry || isTeacher) && (
            <button
              type="button"
              onClick={retryWrongQuestions}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Wrong Answers ({resultData.wrongQuestionIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            New Quiz
          </button>
          <button
            type="button"
            onClick={onOpenRankings}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4" />
            <span>View Rankings</span>
          </button>
        </div>
      </div>

      {/* Detailed Corrections for All Questions */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">
          Question Review & Corrections
        </h2>

        {resultData.results.map((item, idx) => (
          <div
            key={item.questionId}
            className={`bg-white border rounded-xl p-5 grid md:grid-cols-12 gap-5 items-start ${
              item.isCorrect ? 'border-slate-200' : 'border-red-300 bg-red-50/20'
            }`}
          >
            <div className="md:col-span-4">
              <DiagramRenderer diagram={item.diagram} />
            </div>

            <div className="md:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Q{idx + 1} · {item.topicTitle} · {FORMAT_LABELS[item.format]}
                </span>
                {item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Correct</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                    <XCircle className="w-4 h-4" />
                    <span>Wrong</span>
                  </span>
                )}
              </div>

              <h3 className="font-display text-base font-bold text-slate-900">
                {item.prompt}
              </h3>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div
                  className={`p-3 rounded-lg border ${
                    item.isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <p className="font-semibold mb-1">Your Answer</p>
                  <p>{item.studentAnswerDisplay}</p>
                </div>

                <div className="p-3 rounded-lg border bg-emerald-50/60 border-emerald-200 text-emerald-900">
                  <p className="font-semibold mb-1">Correct Answer</p>
                  <p>{item.correctAnswerDisplay}</p>
                </div>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                <span className="font-semibold text-slate-900">Correction Note: </span>
                {item.explanation}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
