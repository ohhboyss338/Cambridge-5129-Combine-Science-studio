import React, { useEffect, useState } from 'react';
import { Award, Lock, Medal, Trophy } from 'lucide-react';
import { fetchRankingsFromFirestore } from '../services/quizService.ts';
import type { AppSettings, RankingEntry, ScienceSection, StudentProfile } from '../types.ts';

interface RankingsBoardProps {
  currentStudent: StudentProfile;
  appSettings?: AppSettings;
}

type RankingScope = 'overall' | ScienceSection | 'topic';

interface TopicOption {
  id: string;
  number: number;
  title: string;
  section: ScienceSection;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RankingsBoard: React.FC<RankingsBoardProps> = ({ currentStudent, appSettings }) => {
  const [scope, setScope] = useState<RankingScope>('overall');
  const [topicId, setTopicId] = useState<string>('bio-1');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [classes, setClasses] = useState<string[]>([]);
  const [topics, setTopics] = useState<TopicOption[]>([]);
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const hiddenForStudent =
    appSettings !== undefined && !appSettings.showRankings && currentStudent.role !== 'teacher';

  useEffect(() => {
    if (hiddenForStudent) {
      setLoading(false);
      return;
    }
    let active = true;
    const fetchRankings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchRankingsFromFirestore({
          scope,
          topicId: scope === 'topic' ? topicId : undefined,
          classFilter,
        });
        if (!active) return;
        setClasses(data.classes || []);
        setTopics(data.topics || []);
        setRankings(data.rankings || []);
      } catch {
        if (active) {
          setRankings([]);
          setError('Unable to load rankings right now. Please try refreshing.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchRankings();
    return () => {
      active = false;
    };
  }, [scope, topicId, classFilter, hiddenForStudent]);

  if (hiddenForStudent) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Class Rankings Currently Hidden
          </h1>
          <p className="text-sm text-slate-600">
            Your Teacher Admin has temporarily hidden the student leaderboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Student & Class Rankings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare performance across Overall Combined Science, individual sections, or any syllabus topic using Student Name and Class.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Trophy className="w-4 h-4 text-amber-600" />
          <span>Signed in as</span>
          <span className="font-semibold text-slate-900">
            {currentStudent.name} ({currentStudent.className})
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'overall', label: 'Overall Combined' },
              { id: 'biology', label: 'Biology' },
              { id: 'chemistry', label: 'Chemistry' },
              { id: 'physics', label: 'Physics' },
              { id: 'topic', label: 'Per Topic' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                scope === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {scope === 'topic' && (
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.section.toUpperCase()}] {t.number}. {t.title}
                </option>
              ))}
            </select>
          )}

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter by class"
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="all">All Classes</option>
            {classes.map((cls) => (
              <option key={cls} value={cls}>
                Class: {cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading rankings...
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-2">
            <Award className="w-8 h-8 text-red-300 mx-auto" />
            <p className="text-sm font-semibold text-red-700">{error}</p>
          </div>
        ) : rankings.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">No completed quizzes in this ranking yet</p>
            <p className="text-xs text-slate-500">
              Complete a 15-question quiz in the Quiz Arena to place your name and class on this leaderboard.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Rank</th>
                  <th className="py-3.5 px-4">Student Name</th>
                  <th className="py-3.5 px-4">Class</th>
                  <th className="py-3.5 px-4 text-right">Avg %</th>
                  <th className="py-3.5 px-4 text-right">Best Score</th>
                  {scope === 'overall' && (
                    <>
                      <th className="py-3.5 px-4 text-right">Biology</th>
                      <th className="py-3.5 px-4 text-right">Chemistry</th>
                      <th className="py-3.5 px-4 text-right">Physics</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 text-right">Quizzes</th>
                  <th className="py-3.5 px-4 text-right">Best Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rankings.map((row, idx) => {
                  const isMe = row.studentId === currentStudent.id;
                  return (
                    <tr
                      key={row.studentId}
                      className={isMe ? 'bg-emerald-50/60 font-medium' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          {idx < 3 && (
                            <Medal
                              className={`w-4 h-4 ${
                                idx === 0
                                  ? 'text-amber-500'
                                  : idx === 1
                                    ? 'text-slate-400'
                                    : 'text-amber-700'
                              }`}
                            />
                          )}
                          <span>#{idx + 1}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-900">
                        {row.name}
                        {isMe && <span className="ml-2 text-xs text-emerald-700 font-semibold">(You)</span>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{row.className}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {row.averagePercentage}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.bestScore}/{row.totalQuestions} ({row.bestPercentage}%)
                      </td>
                      {scope === 'overall' && (
                        <>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                            {row.biologyAvg !== null && row.biologyAvg !== undefined ? `${row.biologyAvg}%` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-sky-700">
                            {row.chemistryAvg !== null && row.chemistryAvg !== undefined ? `${row.chemistryAvg}%` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-indigo-700">
                            {row.physicsAvg !== null && row.physicsAvg !== undefined ? `${row.physicsAvg}%` : '—'}
                          </td>
                        </>
                      )}
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {row.quizzesCompleted}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatTime(row.bestTimeSeconds)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
