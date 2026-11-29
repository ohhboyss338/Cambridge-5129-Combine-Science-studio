import React, { useState } from 'react';
import {
  Atom,
  Dna,
  GitBranch,
  Layers,
  Play,
  Tag,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SCIENCE_GAMES_META, type ScienceGameId } from '../data/scienceGamesData.ts';
import type { AppSettings, ScienceSection, StudentProfile } from '../types.ts';
import { isSoundMuted, setSoundMuted } from '../utils/soundFx.ts';
import { BucketClassifierGame } from './games/BucketClassifierGame.tsx';
import { DiagramFillGame } from './games/DiagramFillGame.tsx';
import { MemoryMatchGame } from './games/MemoryMatchGame.tsx';
import { ProcessChainGame } from './games/ProcessChainGame.tsx';
import { ScienceBlitzGame } from './games/ScienceBlitzGame.tsx';

interface ScienceGamesHubProps {
  student: StudentProfile;
  appSettings: AppSettings;
  section: ScienceSection;
  onSectionChange: (section: ScienceSection) => void;
}

const GAME_ICONS: Record<ScienceGameId, typeof Layers> = {
  diagram_fill: Tag,
  memory: Layers,
  blitz: Timer,
  sequence: GitBranch,
  classifier: Zap,
};

function getBestScoreKey(studentId: string, section: ScienceSection, gameId: ScienceGameId): string {
  return `cam5129_best_${studentId}_${section}_${gameId}`;
}

function readBestScore(studentId: string, section: ScienceSection, gameId: ScienceGameId): number {
  try {
    const raw = window.localStorage.getItem(getBestScoreKey(studentId, section, gameId));
    return raw ? Math.max(0, Number(raw) || 0) : 0;
  } catch {
    return 0;
  }
}

export const ScienceGamesHub: React.FC<ScienceGamesHubProps> = ({
  student,
  appSettings,
  section,
  onSectionChange,
}) => {
  const [activeGame, setActiveGame] = useState<ScienceGameId | null>(null);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [refreshTick, setRefreshTick] = useState(0);

  const isTeacher = student.role === 'teacher';
  const isSectionPaused =
    !isTeacher &&
    (!appSettings.gamesEnabled ||
      (section === 'biology' && !appSettings.biologyEnabled) ||
      (section === 'chemistry' && !appSettings.chemistryEnabled) ||
      (section === 'physics' && !appSettings.physicsEnabled));

  const toggleMute = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
  };

  const handleRecordScore = (gameId: ScienceGameId, score: number) => {
    try {
      const key = getBestScoreKey(student.id, section, gameId);
      const prev = readBestScore(student.id, section, gameId);
      if (score > prev) {
        window.localStorage.setItem(key, String(score));
        setRefreshTick((t) => t + 1);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  if (activeGame) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleMute}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Sound Muted' : 'Sound On'}</span>
          </button>
        </div>

        {activeGame === 'diagram_fill' && (
          <DiagramFillGame
            section={section}
            onExit={() => setActiveGame(null)}
            onRecordScore={(s) => handleRecordScore('diagram_fill', s)}
          />
        )}
        {activeGame === 'memory' && (
          <MemoryMatchGame
            section={section}
            onExit={() => setActiveGame(null)}
            onRecordScore={(s) => handleRecordScore('memory', s)}
          />
        )}
        {activeGame === 'blitz' && (
          <ScienceBlitzGame
            section={section}
            onExit={() => setActiveGame(null)}
            onRecordScore={(s) => handleRecordScore('blitz', s)}
          />
        )}
        {activeGame === 'sequence' && (
          <ProcessChainGame
            section={section}
            onExit={() => setActiveGame(null)}
            onRecordScore={(s) => handleRecordScore('sequence', s)}
          />
        )}
        {activeGame === 'classifier' && (
          <BucketClassifierGame
            section={section}
            onExit={() => setActiveGame(null)}
            onRecordScore={(s) => handleRecordScore('classifier', s)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-best-tick={refreshTick}>
      {/* Section Picker + Sound Toggle */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              1. Pick Your Science Section (Strictly Separated)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each game builds challenges strictly from Biology, Chemistry, or Physics topics in your 5129 syllabus.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleMute}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Sound Muted' : 'Sound On'}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'biology',
                title: 'Biology',
                sub: 'Topics 1–12',
                icon: Dna,
                activeCls: 'border-emerald-600 bg-emerald-50 text-emerald-900',
              },
              {
                id: 'chemistry',
                title: 'Chemistry',
                sub: 'Topics 13–22',
                icon: Atom,
                activeCls: 'border-sky-600 bg-sky-50 text-sky-900',
              },
              {
                id: 'physics',
                title: 'Physics',
                sub: 'Topics 23–27',
                icon: Zap,
                activeCls: 'border-indigo-600 bg-indigo-50 text-indigo-900',
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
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

      {isSectionPaused && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
          This science section is currently paused by your teacher.
        </div>
      )}

      {/* 5 Fun Combined Science Games Grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {SCIENCE_GAMES_META.map((game, index) => {
          const Icon = GAME_ICONS[game.id];
          const best = readBestScore(student.id, section, game.id);
          return (
            <div
              key={game.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      0{index + 1}.
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{game.durationLabel}</span>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {game.title}
                  </h3>
                  <p className="text-sm font-medium text-emerald-700 mt-0.5">
                    {game.subtitle}
                  </p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {game.howToPlay}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  Best ({section}): <strong className="text-slate-900">{best} pts</strong>
                </div>
                <button
                  type="button"
                  disabled={isSectionPaused}
                  onClick={() => setActiveGame(game.id)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Game</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
