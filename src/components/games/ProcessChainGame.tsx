import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PROCESS_CHAINS_BY_SECTION, type ProcessChainPuzzle } from '../../data/scienceGamesData.ts';
import type { ScienceSection } from '../../types.ts';
import { playCorrectSound, playFlipSound, playVictorySound, playWrongSound } from '../../utils/soundFx.ts';

interface ProcessChainGameProps {
  section: ScienceSection;
  onExit: () => void;
  onRecordScore: (score: number) => void;
}

function shuffleGuaranteedDifferent(steps: string[]): string[] {
  const copy = [...steps];
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.some((item, index) => item !== steps[index])) {
      return copy;
    }
  }
  return copy;
}

function pickRounds(section: ScienceSection): ProcessChainPuzzle[] {
  const all = [...PROCESS_CHAINS_BY_SECTION[section]];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, 3);
}

export const ProcessChainGame: React.FC<ProcessChainGameProps> = ({
  section,
  onExit,
  onRecordScore,
}) => {
  const [rounds, setRounds] = useState<ProcessChainPuzzle[]>(() => pickRounds(section));
  const [roundIdx, setRoundIdx] = useState(0);
  const [orderedSteps, setOrderedSteps] = useState<string[]>(() =>
    shuffleGuaranteedDifferent(rounds[0].steps),
  );
  const [checked, setChecked] = useState(false);
  const [roundCorrectCount, setRoundCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [perfectRounds, setPerfectRounds] = useState(0);
  const [finished, setFinished] = useState(false);

  const initSection = () => {
    const nextRounds = pickRounds(section);
    setRounds(nextRounds);
    setRoundIdx(0);
    setOrderedSteps(shuffleGuaranteedDifferent(nextRounds[0].steps));
    setChecked(false);
    setRoundCorrectCount(0);
    setScore(0);
    setPerfectRounds(0);
    setFinished(false);
  };

  useEffect(() => {
    initSection();
  }, [section]);

  const currentPuzzle = rounds[roundIdx];

  const moveStep = (index: number, delta: -1 | 1) => {
    if (checked || finished) return;
    const target = index + delta;
    if (target < 0 || target >= orderedSteps.length) return;
    playFlipSound();
    const copy = [...orderedSteps];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setOrderedSteps(copy);
  };

  const handleCheck = () => {
    if (!currentPuzzle || checked) return;
    let matches = 0;
    orderedSteps.forEach((step, idx) => {
      if (step === currentPuzzle.steps[idx]) matches++;
    });

    const isPerfect = matches === currentPuzzle.steps.length;
    const points = matches * 40 + (isPerfect ? 100 : 0);
    const nextScore = score + points;

    setRoundCorrectCount(matches);
    setScore(nextScore);
    setChecked(true);
    if (isPerfect) {
      setPerfectRounds((p) => p + 1);
      playCorrectSound();
    } else {
      playWrongSound();
    }
  };

  const handleFixAndRetryRound = () => {
    setChecked(false);
  };

  const handleNextRound = () => {
    if (roundIdx + 1 >= rounds.length) {
      setFinished(true);
      playVictorySound();
      onRecordScore(score);
      return;
    }
    const nextIdx = roundIdx + 1;
    setRoundIdx(nextIdx);
    setOrderedSteps(shuffleGuaranteedDifferent(rounds[nextIdx].steps));
    setChecked(false);
    setRoundCorrectCount(0);
  };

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
              Pathway & Process Builder · <span className="capitalize">{section}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Reorder shuffled syllabus pathways from Step 1 to the final step
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-600">
            Round: <strong className="text-slate-900">{Math.min(roundIdx + 1, rounds.length)}/{rounds.length}</strong>
          </span>
          <span className="text-slate-900 font-bold">Score: {score}</span>
        </div>
      </div>

      {finished ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">All 3 Sequence Challenges Complete</p>
            <h3 className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {score} Points
            </h3>
            <p className="text-sm text-slate-600">
              {perfectRounds} / {rounds.length} pathways ordered cleanly on check ({section.charAt(0).toUpperCase() + section.slice(1)}).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={initSection}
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
      ) : currentPuzzle ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700">{currentPuzzle.topicRef}</p>
            <h3 className="font-display text-xl font-bold text-slate-900">
              {currentPuzzle.title}
            </h3>
            <p className="text-sm text-slate-600">{currentPuzzle.directionHint}</p>
          </div>

          <div className="space-y-2.5">
            {orderedSteps.map((stepText, idx) => {
              const isStepRight = checked && stepText === currentPuzzle.steps[idx];
              const isStepWrong = checked && stepText !== currentPuzzle.steps[idx];
              return (
                <div
                  key={stepText}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                    isStepRight
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : isStepWrong
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : 'bg-slate-50/70 border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isStepRight
                          ? 'bg-emerald-700 text-white'
                          : isStepWrong
                            ? 'bg-red-700 text-white'
                            : 'bg-slate-900 text-white'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium leading-snug">{stepText}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {checked ? (
                      isStepRight ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-700" />
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveStep(idx, -1)}
                          aria-label={`Move step ${idx + 1} up`}
                          className="w-9 h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedSteps.length - 1}
                          onClick={() => moveStep(idx, 1)}
                          aria-label={`Move step ${idx + 1} down`}
                          className="w-9 h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {checked && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-2 ${
                roundCorrectCount === currentPuzzle.steps.length
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <p className="font-semibold text-sm">
                {roundCorrectCount} / {currentPuzzle.steps.length} steps in the exact right position
              </p>
              <p className="leading-relaxed">{currentPuzzle.explanation}</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            {!checked ? (
              <>
                <span className="text-xs text-slate-500">
                  Use the up and down arrows to place steps in order.
                </span>
                <button
                  type="button"
                  onClick={handleCheck}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Check Sequence
                </button>
              </>
            ) : (
              <>
                {roundCorrectCount < currentPuzzle.steps.length ? (
                  <button
                    type="button"
                    onClick={handleFixAndRetryRound}
                    className="px-4 py-2.5 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reorder & Try Again</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700">
                    Exact syllabus sequence verified!
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{roundIdx + 1 >= rounds.length ? 'Finish Game' : 'Next Pathway'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
