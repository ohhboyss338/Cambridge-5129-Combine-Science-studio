import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Lightbulb, RotateCcw, Trophy } from 'lucide-react';
import { MEMORY_PAIRS_BY_SECTION } from '../../data/scienceGamesData.ts';
import type { ScienceSection } from '../../types.ts';
import { playCorrectSound, playFlipSound, playVictorySound, playWrongSound } from '../../utils/soundFx.ts';

interface MemoryCard {
  uid: string;
  pairId: string;
  side: 'term' | 'match';
  text: string;
  topicRef: string;
  matched: boolean;
}

interface MemoryMatchGameProps {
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

function buildDeck(section: ScienceSection): MemoryCard[] {
  const chosenPairs = shuffle(MEMORY_PAIRS_BY_SECTION[section]).slice(0, 6);
  const cards: MemoryCard[] = [];
  for (const pair of chosenPairs) {
    cards.push({
      uid: `${pair.id}-t`,
      pairId: pair.id,
      side: 'term',
      text: pair.term,
      topicRef: pair.topicRef,
      matched: false,
    });
    cards.push({
      uid: `${pair.id}-m`,
      pairId: pair.id,
      side: 'match',
      text: pair.match,
      topicRef: pair.topicRef,
      matched: false,
    });
  }
  return shuffle(cards);
}

export const MemoryMatchGame: React.FC<MemoryMatchGameProps> = ({
  section,
  onExit,
  onRecordScore,
}) => {
  const [cards, setCards] = useState<MemoryCard[]>(() => buildDeck(section));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintPairId, setHintPairId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef<number | null>(null);
  const mismatchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCards(buildDeck(section));
    setFlippedIds([]);
    setLocked(false);
    setMoves(0);
    setStreak(0);
    setScore(0);
    setElapsedSec(0);
    setHintPairId(null);
    setFinished(false);
  }, [section]);

  useEffect(() => {
    if (finished) return;
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [finished]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current) window.clearTimeout(mismatchTimerRef.current);
    };
  }, []);

  const restartGame = () => {
    if (mismatchTimerRef.current) window.clearTimeout(mismatchTimerRef.current);
    setCards(buildDeck(section));
    setFlippedIds([]);
    setLocked(false);
    setMoves(0);
    setStreak(0);
    setScore(0);
    setElapsedSec(0);
    setHintPairId(null);
    setFinished(false);
  };

  const handleFlip = (card: MemoryCard) => {
    if (locked || card.matched || flippedIds.includes(card.uid) || finished) return;
    playFlipSound();

    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      setMoves((m) => m + 1);

      const first = cards.find((c) => c.uid === nextFlipped[0]);
      const second = cards.find((c) => c.uid === nextFlipped[1]);

      if (first && second && first.pairId === second.pairId) {
        const nextStreak = streak + 1;
        const pointsEarned = 100 + (nextStreak - 1) * 30;
        const nextScore = score + pointsEarned;

        playCorrectSound();
        setStreak(nextStreak);
        setScore(nextScore);
        setHintPairId(null);

        const updatedCards = cards.map((c) =>
          c.pairId === first.pairId ? { ...c, matched: true } : c,
        );
        setCards(updatedCards);
        setFlippedIds([]);
        setLocked(false);

        if (updatedCards.every((c) => c.matched)) {
          const timeBonus = Math.max(0, 180 - elapsedSec * 2);
          const finalScore = nextScore + timeBonus;
          setScore(finalScore);
          setFinished(true);
          playVictorySound();
          onRecordScore(finalScore);
        }
      } else {
        playWrongSound();
        setStreak(0);
        mismatchTimerRef.current = window.setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
        }, 800);
      }
    }
  };

  const handleUseHint = () => {
    if (locked || finished) return;
    const unmatched = cards.find((c) => !c.matched);
    if (!unmatched) return;
    setHintPairId(unmatched.pairId);
    setScore((s) => Math.max(0, s - 20));
  };

  const matchedCount = cards.filter((c) => c.matched).length / 2;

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
              Concept Memory Flip · <span className="capitalize">{section}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Match each syllabus term or lab test with its exact result
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-600">
            Pairs: <strong className="text-slate-900">{matchedCount}/6</strong>
          </span>
          <span className="text-slate-600">
            Moves: <strong className="text-slate-900">{moves}</strong>
          </span>
          <span className="text-emerald-700 font-semibold">
            Streak: x{Math.max(1, streak)}
          </span>
          <span className="text-slate-900 font-bold">
            Score: {score}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>{elapsedSec}s</span>
          </span>
        </div>
      </div>

      {finished ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">All 6 Syllabus Pairs Matched</p>
            <h3 className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {score} Points
            </h3>
            <p className="text-sm text-slate-600">
              Completed in {elapsedSec}s across {moves} moves ({section.charAt(0).toUpperCase() + section.slice(1)} deck).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={restartGame}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again (New Pairs)</span>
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
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Amber outline shows a hinted pair (-20 pts). Term cards have dark headers; definition cards have light headers.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleUseHint}
                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                onClick={restartGame}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {cards.map((card, index) => {
              const isRevealed = card.matched || flippedIds.includes(card.uid);
              const isHinted = !card.matched && hintPairId === card.pairId;
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => handleFlip(card)}
                  disabled={card.matched}
                  className={`min-h-[124px] p-4 rounded-xl border text-left transition-transform duration-150 flex flex-col justify-between cursor-pointer active:scale-[0.98] ${
                    card.matched
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : isRevealed
                        ? 'bg-white border-slate-900 text-slate-900 shadow-sm'
                        : isHinted
                          ? 'bg-amber-50 border-amber-400 text-slate-800 hover:bg-amber-100/70'
                          : 'bg-slate-900 border-slate-800 text-white hover:bg-slate-800'
                  }`}
                >
                  {isRevealed ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                        <span className={card.matched ? 'text-emerald-700' : 'text-slate-500'}>
                          {card.topicRef} · {card.side === 'term' ? 'Concept' : 'Result'}
                        </span>
                        {card.matched && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold leading-snug mt-2">
                        {card.text}
                      </p>
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-sm font-semibold text-slate-200">
                        {isHinted ? 'Hinted Card — Tap to Reveal' : 'Tap to Flip'}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
