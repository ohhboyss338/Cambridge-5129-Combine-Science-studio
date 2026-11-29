import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  Dna,
  Edit3,
  Gamepad2,
  Layers,
  Lock,
  LogOut,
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
import { computeQuizDurationSeconds, DEFAULT_APP_SETTINGS } from '../services/adminService.ts';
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
  onOpenStudyNotes: (section: ScienceSection, topicId: string) => void;
  onOpenRankings: (scope?: 'overall' | ScienceSection | 'topic', topicId?: string) => void;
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
  mcq: 'Multiple Choice (MCQ)',
  fill: 'Fill in the Blank',
  mixed: 'All 4 Formats Mixed',
  matching: 'Matching Pairs',
  labelling: 'Diagram Labelling',
};

const QUESTION_COUNT_PRESETS = [10, 15, 20, 30, 45, 55];

export const QuizArena: React.FC<QuizArenaProps> = ({
  student,
  appSettings = DEFAULT_APP_SETTINGS,
  initialSection = 'biology',
  initialTopicId = 'all',
  onOpenStudyNotes,
  onOpenRankings,
}) => {
  const [section, setSection] = useState<ScienceSection>(initialSection);
  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [format, setFormat] = useState<FormatOption>('mcq');
  const [questionCount, setQuestionCount] = useState<number>(() =>
    Math.max(10, Math.min(55, appSettings.questionsPerQuiz || 10)),
  );
  const [arenaMode, setArenaMode] = useState<'exam' | 'games'>('exam');

  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [questions, setQuestions] = useState<ClientQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, StudentAnswerValue>>({});
  const [activePin, setActivePin] = useState<number | null>(1);
  const computedDurationSeconds = useMemo(
    () => computeQuizDurationSeconds(questionCount, appSettings.secondsPer10Questions),
    [questionCount, appSettings.secondsPer10Questions],
  );
  const [secondsLeft, setSecondsLeft] = useState(computedDurationSeconds);
  const [activeDuration, setActiveDuration] = useState(computedDurationSeconds);
  const [isRetry, setIsRetry] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultData, setResultData] = useState<QuizResultPayload | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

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

  const readTopicSet = useMemo(() => new Set(student.readTopicIds || []), [student.readTopicIds]);
  const sectionReadCount = useMemo(
    () => sectionTopics.filter((t) => readTopicSet.has(t.id)).length,
    [sectionTopics, readTopicSet],
  );
  const mustReadFirst = !isTeacher && appSettings.requireNotesBeforeQuiz;
  const isNotesGateLocked =
    mustReadFirst &&
    (topicId === 'all' ? sectionReadCount === 0 : !readTopicSet.has(topicId));
  const targetTopicForNotes = topicId === 'all' ? sectionTopics[0]?.id || 'bio-1' : topicId;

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
    if (isNotesGateLocked) {
      setError('Please read the Mind Map & Notes for this topic first before answering the quiz.');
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
        questionCount,
        durationSeconds: computedDurationSeconds,
      });
      setQuestions(data.questions || []);
      setCurrentIdx(0);
      setAnswers({});
      setActivePin(1);
      setActiveDuration(data.durationSeconds || computedDurationSeconds);
      setSecondsLeft(data.durationSeconds || computedDurationSeconds);
      setIsRetry(false);
      setResultData(null);
      setConfirmExit(false);
      setPhase('active');
    } catch {
      setError('Unable to load quiz questions. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExitQuiz = () => {
    setConfirmExit(false);
    setPhase('setup');
    setQuestions([]);
    setAnswers({});
    setCurrentIdx(0);
    setActivePin(1);
    setResultData(null);
    setError('');
  };

  const retryWrongQuestions = async () => {
    if (!resultData || resultData.wrongQuestionIds.length === 0) return;
    setError('');
    setLoading(true);
    try {
      const retryDuration = computeQuizDurationSeconds(
        Math.max(10, resultData.wrongQuestionIds.length),
        appSettings.secondsPer10Questions,
      );
      const data = await buildRetryQuiz(resultData.wrongQuestionIds, retryDuration);
      if (data.questions.length === 0) {
        setError('No valid wrong questions found for retry.');
        return;
      }
      setQuestions(data.questions);
      setCurrentIdx(0);
      setAnswers({});
      setActivePin(1);
      setActiveDuration(data.durationSeconds || retryDuration);
      setSecondsLeft(data.durationSeconds || retryDuration);
      setIsRetry(true);
      setResultData(null);
      setConfirmExit(false);
      setPhase('active');
    } finally {
      setLoading(false);
    }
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
        <div className="bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/70 border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {arenaMode === 'exam' ? 'Classic Quiz Arena' : 'Combined Science Games (5)'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {arenaMode === 'exam'
                ? `Choose MCQ, Fill in the Blank, or Mix · 10–55 questions · ${formatTimer(appSettings.secondsPer10Questions)} per 10 questions.`
                : '5 fun interactive games covering Biology, Chemistry, and Physics without mixing sections.'}
            </p>
          </div>

          {/* Clear Separate Mode Chooser: Classic Quiz vs Science Games */}
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setArenaMode('exam')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                arenaMode === 'exam'
                  ? 'border-emerald-600 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  arenaMode === 'exam' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <Timer className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-base font-bold">Classic Quiz</p>
                <p
                  className={`text-xs mt-0.5 ${
                    arenaMode === 'exam' ? 'text-emerald-50' : 'text-slate-500'
                  }`}
                >
                  Choose MCQ, Fill in the Blank, or Mix · 10–55 timed questions
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setArenaMode('games')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                arenaMode === 'games'
                  ? 'border-sky-600 bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  arenaMode === 'games' ? 'bg-white/20 text-white' : 'bg-sky-50 text-sky-700'
                }`}
              >
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-base font-bold">Science Games (5)</p>
                <p
                  className={`text-xs mt-0.5 ${
                    arenaMode === 'games' ? 'text-sky-50' : 'text-slate-500'
                  }`}
                >
                  Diagram Label Fill-in-Blank, Memory Flip, 60s Blitz, Pathway & Classifier
                </p>
              </div>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="quiz-topic-select" className="block text-sm font-semibold text-slate-900">
                2. Select Topic Scope (Within {section.charAt(0).toUpperCase() + section.slice(1)} Only)
              </label>
              {!isTeacher && (
                <span className="text-xs font-medium text-slate-500">
                  {sectionReadCount}/{sectionTopics.length} topics read
                </span>
              )}
            </div>
            <select
              id="quiz-topic-select"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="all">
                Mix All {section.charAt(0).toUpperCase() + section.slice(1)} Topics ({questionCount} Random Questions)
              </option>
              {sectionTopics.map((t) => {
                const readMark = !isTeacher && readTopicSet.has(t.id) ? ' ✓ Notes Read' : !isTeacher && mustReadFirst ? ' (Read Notes First)' : '';
                return (
                  <option key={t.id} value={t.id}>
                    Topic {t.number}: {t.title}{readMark}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Step 1 Reading Gate Warning if Student hasn't read Notes & Mind Map */}
          {isNotesGateLocked && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-amber-900">
                    Read Mind Map & Notes First to Unlock This Quiz
                  </p>
                  <p className="text-xs text-amber-800">
                    {topicId === 'all'
                      ? `Read at least 1 ${section} topic in Study Hub (Mind Map + Notes) before taking a mixed quiz.`
                      : 'Open this topic in Study Hub, read the mind map and notes, and click "I Have Read These Notes" to unlock.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenStudyNotes(section, targetTopicForNotes)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Notes & Mind Map First →</span>
              </button>
            </div>
          )}

          {/* Step 3: Clearly Separated Question Mode (MCQ vs Fill in the Blank vs Mix) */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900">
              3. Choose Classic Quiz Question Type
            </label>

            <div className="grid sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'mcq',
                    title: 'MCQ (Multiple Choice)',
                    desc: 'Select 1 correct option from 4 shuffled choices',
                    icon: CheckSquare,
                    activeCls: 'border-emerald-600 bg-emerald-50 text-emerald-950',
                  },
                  {
                    id: 'fill',
                    title: 'Fill in the Blank',
                    desc: 'Type the missing scientific term, formula, or value',
                    icon: Edit3,
                    activeCls: 'border-sky-600 bg-sky-50 text-sky-950',
                  },
                  {
                    id: 'mixed',
                    title: 'Mix (All Formats)',
                    desc: 'Balanced mix of MCQ, Fill in the Blank, Matching & Diagrams',
                    icon: Layers,
                    activeCls: 'border-indigo-600 bg-indigo-50 text-indigo-950',
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = format === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFormat(item.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                      active
                        ? item.activeCls
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-display text-sm font-bold">{item.title}</p>
                      <p className="text-xs opacity-80 mt-0.5">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 font-medium">
                Or practice a focused visual format:
              </span>
              {(['matching', 'labelling'] as const).map((fmt) => {
                const active = format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {FORMAT_LABELS[fmt]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Number of Questions (10–55) & Auto-Calculated Timer */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="quiz-count-slider" className="block text-sm font-semibold text-slate-900">
                4. Choose Number of Questions (10 – 55)
              </label>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {questionCount} Questions · {formatTimer(computedDurationSeconds)} Timer ({Math.round(appSettings.secondsPer10Questions / 60)} min / 10 Qs)
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {QUESTION_COUNT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuestionCount(preset)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    questionCount === preset
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {preset} Qs
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 pt-1">
              <span className="text-xs font-mono text-slate-500">10</span>
              <input
                id="quiz-count-slider"
                type="range"
                min={10}
                max={55}
                step={1}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="flex-1 accent-emerald-700 cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500">55</span>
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
              Randomized per student so classmates receive different questions & shuffled choices.
            </div>
            <button
              type="button"
              onClick={startQuiz}
              disabled={loading || isSectionDisabledForStudent || isNotesGateLocked}
              className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {isSectionDisabledForStudent
                  ? 'Quiz Paused by Teacher'
                  : isNotesGateLocked
                    ? 'Read Notes First to Unlock'
                    : loading
                      ? 'Preparing Quiz...'
                      : `Start ${questionCount}-Question Quiz (${formatTimer(computedDurationSeconds)})`}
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
        {/* Quiz Top Status Header with Timer & Exit Quiz Button */}
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-display font-bold text-slate-900 capitalize">
              {section} Classic Quiz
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

          <div className="flex flex-wrap items-center gap-3">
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

            {!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Exit Quiz</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
                <span className="text-xs font-semibold text-red-900">Leave quiz?</span>
                <button
                  type="button"
                  onClick={handleExitQuiz}
                  className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-2.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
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

        {/* Unified Question Card: Question Prompt Directly ON TOP of the Picture Diagram */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 border-b border-slate-200 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{q.topicTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">{FORMAT_LABELS[q.format]}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {q.prompt}
            </h2>
          </div>

          <div className="p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <DiagramRenderer
                diagram={q.diagram}
                activePinNumber={q.format === 'labelling' ? activePin : null}
                onSelectPin={(num) => setActivePin(num)}
                selectedPinLabels={q.format === 'labelling' ? currentMapAnswer : undefined}
              />
            </div>

            <div className="lg:col-span-6 space-y-5">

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
            {resultData.isRetry ? 'Second-Chance Practice Complete' : `${section} Quiz Marks`}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
            Marks: {resultData.score} / {resultData.total} ({resultData.percentage}%)
          </h1>
          <p className="text-sm text-slate-600">
            Time taken: <span className="font-mono font-semibold text-slate-900">{formatTimer(resultData.elapsedSeconds)}</span> ·{' '}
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
            onClick={() =>
              onOpenRankings(topicId !== 'all' ? 'topic' : section, topicId !== 'all' ? topicId : undefined)
            }
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4" />
            <span>View Topic Ranking</span>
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
              <DiagramRenderer
                diagram={item.diagram}
                selectedPinLabels={
                  item.format === 'labelling' && item.diagram.pins
                    ? Object.fromEntries(
                        item.diagram.pins.map((p) => [String(p.number), p.correctLabel]),
                      )
                    : undefined
                }
              />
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
