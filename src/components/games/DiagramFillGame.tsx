import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  HelpCircle,
  RotateCcw,
  Send,
  Tag,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getQuestionsBySection } from '../../data/quizBank.ts';
import {
  DIAGRAM_FILL_CHALLENGES_BY_SECTION,
  type DiagramFillChallenge,
} from '../../data/scienceGamesData.ts';
import { getMergedQuestionBank } from '../../services/questionAdminService.ts';
import type { QuizDiagramSpec, ScienceSection } from '../../types.ts';
import { playCorrectSound, playVictorySound, playWrongSound } from '../../utils/soundFx.ts';
import { DiagramRenderer } from '../DiagramRenderer.tsx';

interface DiagramFillGameProps {
  section: ScienceSection;
  onExit: () => void;
  onRecordScore: (score: number) => void;
}

interface MissedPinReview {
  topicRef: string;
  promptWithBlank: string;
  typed: string;
  correct: string;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeLabel(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[₂₃₄⁺⁻]/g, (ch) => {
      const map: Record<string, string> = { '₂': '2', '₃': '3', '₄': '4', '⁺': '+', '⁻': '-' };
      return map[ch] || ch;
    })
    .replace(/\s+/g, ' ');
}

export const DiagramFillGame: React.FC<DiagramFillGameProps> = ({
  section,
  onExit,
  onRecordScore,
}) => {
  const [challenges, setChallenges] = useState<DiagramFillChallenge[]>(() =>
    shuffle(DIAGRAM_FILL_CHALLENGES_BY_SECTION[section] || []),
  );
  const [diagramMap, setDiagramMap] = useState<Record<string, QuizDiagramSpec>>(() => {
    const map: Record<string, QuizDiagramSpec> = {};
    for (const q of getQuestionsBySection(section)) {
      map[q.id] = q.diagram;
    }
    return map;
  });

  const [idx, setIdx] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missed, setMissed] = useState<MissedPinReview[]>([]);
  const [finished, setFinished] = useState(false);

  const restartGame = () => {
    setChallenges(shuffle(DIAGRAM_FILL_CHALLENGES_BY_SECTION[section] || []));
    setIdx(0);
    setTypedAnswer('');
    setShowHint(false);
    setFeedback(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setMissed([]);
    setFinished(false);
  };

  useEffect(() => {
    let active = true;
    restartGame();
    void getMergedQuestionBank()
      .then((merged) => {
        if (!active) return;
        const map: Record<string, QuizDiagramSpec> = {};
        for (const q of merged) {
          if (q.section === section) {
            map[q.id] = q.diagram;
          }
        }
        setDiagramMap((prev) => ({ ...prev, ...map }));
      })
      .catch(() => {
        // Keep local diagram fallback
      });
    return () => {
      active = false;
    };
  }, [section]);

  const current = challenges[idx] || null;
  const activeDiagram = useMemo(() => {
    if (!current) return null;
    const base = diagramMap[current.sourceQuestionId];
    if (!base) return null;
    // Focus only the target pin for clean diagram fill-in-the-blank clarity
    const matchingPin = base.pins?.find((p) => p.number === current.pinNumber);
    return {
      ...base,
      pins: matchingPin ? [matchingPin] : base.pins,
    };
  }, [current, diagramMap]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!current || feedback || finished) return;
    const cleaned = normalizeLabel(typedAnswer);
    if (!cleaned) return;

    const acceptedSet = new Set([
      normalizeLabel(current.answer),
      ...current.acceptedAnswers.map(normalizeLabel),
    ]);
    const isCorrect = acceptedSet.has(cleaned);

    if (isCorrect) {
      const nextStreak = streak + 1;
      const basePts = showHint ? 75 : 100;
      const gained = basePts + Math.min(4, nextStreak - 1) * 20;
      const nextScore = score + gained;
      playCorrectSound();
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
      setFeedback({
        ok: true,
        text: `Correct! "${current.answer}" (+${gained} pts)`,
      });
    } else {
      playWrongSound();
      setStreak(0);
      setMissed((prev) => [
        ...prev,
        {
          topicRef: current.topicRef,
          promptWithBlank: current.promptWithBlank,
          typed: typedAnswer.trim() || '(blank)',
          correct: current.answer,
          explanation: current.explanation,
        },
      ]);
      setFeedback({
        ok: false,
        text: `Expected label: "${current.answer}"`,
      });
    }
  };

  const handleNext = () => {
    if (idx + 1 >= challenges.length) {
      setFinished(true);
      playVictorySound();
      onRecordScore(score);
    } else {
      setIdx((i) => i + 1);
      setTypedAnswer('');
      setShowHint(false);
      setFeedback(null);
    }
  };

  const accuracy =
    challenges.length > 0 ? Math.round((correctCount / challenges.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Top Game HUD */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit to Games</span>
          </button>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Diagram Label Fill-in-Blank · <span className="capitalize">{section}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Read the question above the picture and type the missing label for the highlighted pin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-600 font-semibold">
            Pin {Math.min(idx + 1, challenges.length)} / {challenges.length}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
            <Flame className="w-4 h-4" />
            <span>{streak}</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
            Score: {score}
          </span>
        </div>
      </div>

      {finished ? (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                Diagram Labelling Complete
              </p>
              <h3 className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {score} Points
              </h3>
              <p className="text-sm text-slate-600">
                {correctCount}/{challenges.length} labels correct ({accuracy}%) · Best streak: {bestStreak}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={restartGame}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
              >
                Choose Another Game
              </button>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h4 className="font-display text-lg font-bold text-slate-900">
                Diagram Labels to Review ({missed.length})
              </h4>
              <div className="space-y-3">
                {missed.map((item, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-red-200 bg-red-50/30 space-y-1.5 text-xs"
                  >
                    <p className="text-slate-500 font-semibold">{item.topicRef}</p>
                    <p className="font-semibold text-slate-900 text-sm">{item.promptWithBlank}</p>
                    <p className="text-red-700">Your answer: {item.typed}</p>
                    <p className="text-emerald-800 font-semibold">Correct label: {item.correct}</p>
                    <p className="text-slate-600">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : current ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {/* Question & Fill-in-Blank Prompt Directly ON TOP of the Picture Diagram */}
          <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-50/80 via-white to-emerald-50/70 border-b border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-800 bg-sky-100/80 px-2.5 py-1 rounded-lg">
                <Tag className="w-3.5 h-3.5" />
                <span>
                  {current.topicRef} · Pin #{current.pinNumber}
                </span>
              </span>
              <span className="text-slate-500 font-medium">
                Type the missing label for Pin #{current.pinNumber} below
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {current.promptWithBlank}
            </h3>
          </div>

          <div className="p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
            {/* Picture Diagram directly underneath the question prompt */}
            <div className="lg:col-span-7">
              {activeDiagram ? (
                <DiagramRenderer
                  diagram={activeDiagram}
                  activePinNumber={current.pinNumber}
                  selectedPinLabels={
                    feedback
                      ? { [String(current.pinNumber)]: current.answer }
                      : undefined
                  }
                />
              ) : (
                <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  Loading diagram...
                </div>
              )}
            </div>

            {/* Fill-in-the-Blank Answer Box */}
            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <label
                  htmlFor="diagram-fill-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Fill in the blank for Pin #{current.pinNumber}
                </label>
                <input
                  id="diagram-fill-input"
                  type="text"
                  autoComplete="off"
                  disabled={feedback !== null}
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder="Type diagram label..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-50"
                />

                {showHint && !feedback && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-medium">
                    Hint: {current.hint}
                  </p>
                )}

                {!feedback && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={!typedAnswer.trim()}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Check Label</span>
                    </button>
                    {!showHint && (
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Letter Hint</span>
                      </button>
                    )}
                  </div>
                )}
              </form>

              {feedback && (
                <div className="space-y-3">
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      feedback.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {feedback.ok ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{current.explanation}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{idx + 1 >= challenges.length ? 'Finish & View Score' : 'Next Diagram Pin'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
