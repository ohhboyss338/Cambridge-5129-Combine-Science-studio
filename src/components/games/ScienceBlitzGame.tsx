import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getQuestionsBySection } from '../../data/quizBank.ts';
import { getMergedQuestionBank } from '../../services/questionAdminService.ts';
import type { QuizQuestion, ScienceSection } from '../../types.ts';
import { playCorrectSound, playVictorySound, playWrongSound } from '../../utils/soundFx.ts';
import { DiagramRenderer } from '../DiagramRenderer.tsx';

interface BlitzItem {
  id: string;
  topicTitle: string;
  prompt: string;
  options: string[];
  correctOption: string;
  explanation: string;
  diagram: QuizQuestion['diagram'];
}

interface MissedBlitz {
  prompt: string;
  chosen: string;
  correct: string;
  explanation: string;
}

interface ScienceBlitzGameProps {
  section: ScienceSection;
  onExit: () => void;
  onRecordScore: (score: number) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBlitzDeck(section: ScienceSection): BlitzItem[] {
  const mcqs = getQuestionsBySection(section).filter(
    (q) => q.format === 'mcq' && Array.isArray(q.options) && q.options.length >= 2 && q.correctOption,
  );
  return shuffle(mcqs).map((q) => ({
    id: q.id,
    topicTitle: q.topicTitle,
    prompt: q.prompt,
    options: shuffle(q.options!),
    correctOption: q.correctOption!,
    explanation: q.explanation,
    diagram: q.diagram,
  }));
}

export const ScienceBlitzGame: React.FC<ScienceBlitzGameProps> = ({
  section,
  onExit,
  onRecordScore,
}) => {
  const [deck, setDeck] = useState<BlitzItem[]>(() => buildBlitzDeck(section));
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [missed, setMissed] = useState<MissedBlitz[]>([]);
  const [finished, setFinished] = useState(false);

  const advanceTimerRef = useRef<number | null>(null);

  const restartGame = () => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    setDeck(buildBlitzDeck(section));
    setIdx(0);
    setSecondsLeft(60);
    setLives(3);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setFeedback(null);
    setMissed([]);
    setFinished(false);
  };

  useEffect(() => {
    let active = true;
    restartGame();
    void getMergedQuestionBank()
      .then((merged) => {
        if (!active) return;
        const mcqs = merged.filter(
          (q) =>
            q.section === section &&
            q.format === 'mcq' &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            q.correctOption,
        );
        if (mcqs.length > 0) {
          setDeck(
            shuffle(mcqs).map((q) => ({
              id: q.id,
              topicTitle: q.topicTitle,
              prompt: q.prompt,
              options: shuffle(q.options!),
              correctOption: q.correctOption!,
              explanation: q.explanation,
              diagram: q.diagram,
            })),
          );
        }
      })
      .catch(() => {
        // Keep local deck fallback
      });
    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    if (finished) return;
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
  }, [finished]);

  useEffect(() => {
    if (!finished && secondsLeft === 0) {
      setFinished(true);
      playVictorySound();
      onRecordScore(score);
    }
  }, [secondsLeft, finished, score]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const currentQuestion = useMemo(() => deck[idx % Math.max(1, deck.length)], [deck, idx]);

  const handleChoose = (option: string) => {
    if (finished || feedback !== null || !currentQuestion) return;

    const isCorrect = option === currentQuestion.correctOption;
    setAnsweredCount((c) => c + 1);

    if (isCorrect) {
      const nextStreak = streak + 1;
      const gained = 50 + Math.min(5, nextStreak - 1) * 15;
      const nextScore = score + gained;
      playCorrectSound();
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
      setScore(nextScore);
      setFeedback({ ok: true, text: `Correct! +${gained} pts` });

      // Bonus +3 seconds every 3 streak answers
      if (nextStreak % 3 === 0) {
        setSecondsLeft((s) => Math.min(75, s + 3));
      }

      advanceTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        setIdx((i) => i + 1);
      }, 450);
    } else {
      const nextLives = lives - 1;
      playWrongSound();
      setStreak(0);
      setLives(nextLives);
      setMissed((prev) => [
        ...prev,
        {
          prompt: currentQuestion.prompt,
          chosen: option,
          correct: currentQuestion.correctOption,
          explanation: currentQuestion.explanation,
        },
      ]);
      setFeedback({ ok: false, text: `Answer: ${currentQuestion.correctOption}` });

      advanceTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        if (nextLives <= 0) {
          setFinished(true);
          onRecordScore(score);
        } else {
          setIdx((i) => i + 1);
        }
      }, 950);
    }
  };

  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Top HUD */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Games</span>
          </button>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              60s Science Blitz · <span className="capitalize">{section}</span>
            </h2>
            <p className="text-xs text-slate-500">
              3-streak adds +3s · Rapid diagram & concept questions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < lives ? 'fill-red-600 text-red-600' : 'text-slate-300'}`}
              />
            ))}
            <span className="ml-1 text-slate-700">{lives}/3</span>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
            <Flame className="w-4 h-4" />
            <span>{streak}</span>
          </span>
          <span className="text-slate-900 font-bold">Score: {score}</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
              secondsLeft <= 12 ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{secondsLeft}s</span>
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
              <p className="text-xs font-semibold text-emerald-700">
                {lives <= 0 ? 'Out of Lives — Round Complete' : '60 Seconds Complete'}
              </p>
              <h3 className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {score} Points
              </h3>
              <p className="text-sm text-slate-600">
                {correctCount}/{answeredCount} correct ({accuracy}%) · Best streak: {bestStreak}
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
                Missed Questions Review ({missed.length})
              </h4>
              <div className="space-y-3">
                {missed.map((item, i) => (
                  <div key={i} className="p-4 rounded-xl border border-red-200 bg-red-50/30 space-y-1.5 text-xs">
                    <p className="font-semibold text-slate-900 text-sm">{item.prompt}</p>
                    <p className="text-red-700">Your choice: {item.chosen}</p>
                    <p className="text-emerald-800 font-semibold">Correct answer: {item.correct}</p>
                    <p className="text-slate-600">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : currentQuestion ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>{currentQuestion.topicTitle}</span>
              <span className="font-mono tabular-nums">Card #{idx + 1}</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {currentQuestion.prompt}
            </h3>
          </div>

          <div className="p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <DiagramRenderer diagram={currentQuestion.diagram} />
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isCorrectOpt = feedback && opt === currentQuestion.correctOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={feedback !== null}
                      onClick={() => handleChoose(opt)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                        isCorrectOpt
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold text-slate-400 mt-0.5">
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                    feedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
