import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CLASSIFIER_DECKS_BY_SECTION, type ClassifierDeck } from '../../data/scienceGamesData.ts';
import type { ScienceSection } from '../../types.ts';
import { playCorrectSound, playVictorySound, playWrongSound } from '../../utils/soundFx.ts';

interface BucketClassifierGameProps {
  section: ScienceSection;
  onExit: () => void;
  onRecordScore: (score: number) => void;
}

interface ShuffledCard {
  id: string;
  item: string;
  bucketId: string;
  reason: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const BucketClassifierGame: React.FC<BucketClassifierGameProps> = ({
  section,
  onExit,
  onRecordScore,
}) => {
  const decks = CLASSIFIER_DECKS_BY_SECTION[section];
  const [deckIdx, setDeckIdx] = useState(0);
  const activeDeck: ClassifierDeck = decks[deckIdx % decks.length];

  const [cards, setCards] = useState<ShuffledCard[]>(() => shuffle(activeDeck.cards));
  const [cardIdx, setCardIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{
    ok: boolean;
    title: string;
    reason: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  const resetDeck = (nextDeckIndex: number) => {
    const targetDeck = decks[nextDeckIndex % decks.length];
    setDeckIdx(nextDeckIndex % decks.length);
    setCards(shuffle(targetDeck.cards));
    setCardIdx(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setLastFeedback(null);
    setFinished(false);
  };

  useEffect(() => {
    resetDeck(0);
  }, [section]);

  const currentCard = cards[cardIdx];

  const handleSortIntoBucket = (bucketId: string) => {
    if (!currentCard || finished) return;

    const isCorrect = currentCard.bucketId === bucketId;
    const expectedBucket = activeDeck.buckets.find((b) => b.id === currentCard.bucketId);
    let nextScore = score;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const gained = 60 + (nextStreak - 1) * 20;
      nextScore = score + gained;
      setStreak(nextStreak);
      setScore(nextScore);
      setCorrectCount((c) => c + 1);
      playCorrectSound();
      setLastFeedback({
        ok: true,
        title: `Sorted into ${expectedBucket?.label} (+${gained} pts)`,
        reason: currentCard.reason,
      });
    } else {
      setStreak(0);
      playWrongSound();
      setLastFeedback({
        ok: false,
        title: `Belongs in ${expectedBucket?.label}`,
        reason: currentCard.reason,
      });
    }

    if (cardIdx + 1 >= cards.length) {
      setFinished(true);
      playVictorySound();
      onRecordScore(nextScore);
    } else {
      setCardIdx((i) => i + 1);
    }
  };

  const accuracy = cards.length > 0 ? Math.round((correctCount / cards.length) * 100) : 0;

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
              Lab Bucket Classifier · <span className="capitalize">{section}</span>
            </h2>
            <p className="text-xs text-slate-500">
              {activeDeck.topicRef} · {activeDeck.title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-600">
            Card: <strong className="text-slate-900">{Math.min(cardIdx + (finished ? 0 : 1), cards.length)}/{cards.length}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
            <Flame className="w-4 h-4" />
            <span>{streak}</span>
          </span>
          <span className="text-slate-900 font-bold">Score: {score}</span>
        </div>
      </div>

      {/* Deck Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Topic Deck:</span>
        {decks.map((d, i) => (
          <button
            key={d.id}
            type="button"
            onClick={() => resetDeck(i)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              i === deckIdx
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {d.title}
          </button>
        ))}
      </div>

      {finished ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">Classification Complete</p>
            <h3 className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {score} Points
            </h3>
            <p className="text-sm text-slate-600">
              {correctCount} / {cards.length} sorted accurately ({accuracy}%).
            </p>
          </div>

          {lastFeedback && (
            <div className="max-w-lg mx-auto p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700">
              <strong className="text-slate-900">Last card note: </strong>
              {lastFeedback.reason}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => resetDeck(deckIdx)}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Deck Again</span>
            </button>
            <button
              type="button"
              onClick={() => resetDeck((deckIdx + 1) % decks.length)}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              Next Deck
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
      ) : currentCard ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Active Card Stage */}
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Tap the matching category bucket for this syllabus item
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {currentCard.item}
            </h3>
          </div>

          {/* Buckets */}
          <div className="grid sm:grid-cols-2 gap-4">
            {activeDeck.buckets.map((bucket) => (
              <button
                key={bucket.id}
                type="button"
                onClick={() => handleSortIntoBucket(bucket.id)}
                className="min-h-[104px] p-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 text-left transition-colors group cursor-pointer flex flex-col justify-between"
              >
                <span className="font-display text-lg font-bold">{bucket.label}</span>
                <span className="text-xs text-slate-500 group-hover:text-slate-300">
                  {bucket.hint}
                </span>
              </button>
            ))}
          </div>

          {lastFeedback && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                lastFeedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {lastFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              )}
              <div>
                <p className="font-semibold">{lastFeedback.title}</p>
                <p className="mt-0.5 opacity-90">{lastFeedback.reason}</p>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
