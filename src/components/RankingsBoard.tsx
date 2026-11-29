import React, { useEffect, useState } from 'react';
import { Award, Download, Lock, Medal, ShieldCheck, Trophy } from 'lucide-react';
import { fetchRankingsFromFirestore } from '../services/quizService.ts';
import type { AppSettings, RankingEntry, ScienceSection, StudentProfile } from '../types.ts';

interface RankingsBoardProps {
  currentStudent: StudentProfile;
  appSettings?: AppSettings;
  initialScope?: RankingScope;
  initialTopicId?: string;
  onOpenAdminModeration?: () => void;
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

export const RankingsBoard: React.FC<RankingsBoardProps> = ({
  currentStudent,
  appSettings,
  initialScope = 'topic',
  initialTopicId = 'bio-1',
  onOpenAdminModeration,
}) => {
  const [scope, setScope] = useState<RankingScope>(initialScope);
  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [classFilter, setClassFilter] = useState<string>('all');
  const [classes, setClasses] = useState<string[]>([]);
  const [topics, setTopics] = useState<TopicOption[]>([]);
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  useEffect(() => {
    if (initialTopicId && initialTopicId !== 'all') {
      setTopicId(initialTopicId);
    }
  }, [initialTopicId]);

  const isTeacher = currentStudent.role === 'teacher';
  const hiddenForStudent =
    appSettings !== undefined && !appSettings.showRankings && !isTeacher;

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

  const handleExportCsv = () => {
    const header = ['Rank', 'Student Name', 'Class', 'Avg %', 'Best Score', 'Biology Avg', 'Chemistry Avg', 'Physics Avg', 'Quizzes', 'Best Time'];
    const lines = rankings.map((r, i) => [
      String(i + 1),
      `"${r.name.replace(/"/g, '""')}"`,
      `"${r.className.replace(/"/g, '""')}"`,
      `${r.averagePercentage}%`,
      `${r.bestScore}/${r.totalQuestions} (${r.bestPercentage}%)`,
      r.biologyAvg !== null && r.biologyAvg !== undefined ? `${r.biologyAvg}%` : '-',
      r.chemistryAvg !== null && r.chemistryAvg !== undefined ? `${r.chemistryAvg}%` : '-',
      r.physicsAvg !== null && r.physicsAvg !== undefined ? `${r.physicsAvg}%` : '-',
      String(r.quizzesCompleted),
      formatTime(r.bestTimeSeconds),
    ].join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cambridge-5129-rankings-${scope}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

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
      <div className="bg-gradient-to-r from-amber-50 via-white to-emerald-50 border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Student & Class Rankings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare performance across Overall Combined Science, individual sections, or any syllabus topic using Student Name and Class.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isTeacher && rankings.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
          {isTeacher && onOpenAdminModeration && (
            <button
              type="button"
              onClick={onOpenAdminModeration}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Moderate Rankings</span>
            </button>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-white px-3.5 py-2 rounded-xl border border-slate-200">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="font-semibold text-slate-900">
              {currentStudent.name} · {currentStudent.className}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'topic', label: 'By Topic', activeCls: 'bg-amber-600 text-white' },
              { id: 'overall', label: 'Overall Combined', activeCls: 'bg-slate-900 text-white' },
              { id: 'biology', label: 'Biology', activeCls: 'bg-emerald-700 text-white' },
              { id: 'chemistry', label: 'Chemistry', activeCls: 'bg-sky-700 text-white' },
              { id: 'physics', label: 'Physics', activeCls: 'bg-indigo-700 text-white' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                scope === tab.id
                  ? tab.activeCls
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
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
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
              Complete a quiz in the Quiz Arena to place your name, class, score, and time taken on this topic leaderboard.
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
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-4 text-right">Avg %</th>
                  {scope === 'overall' && (
                    <>
                      <th className="py-3.5 px-4 text-right text-emerald-800">Biology</th>
                      <th className="py-3.5 px-4 text-right text-sky-800">Chemistry</th>
                      <th className="py-3.5 px-4 text-right text-indigo-800">Physics</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 text-right">Quizzes</th>
                  <th className="py-3.5 px-4 text-right">Time Taken</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rankings.map((row, idx) => {
                  const isMe = row.studentId === currentStudent.id;
                  const rowTint = isMe
                    ? 'bg-emerald-50/70 font-medium'
                    : idx === 0
                      ? 'bg-amber-50/50'
                      : 'hover:bg-slate-50/80';
                  return (
                    <tr key={row.studentId} className={rowTint}>
                      <td className="py-3.5 px-4 font-mono tabular-nums font-bold">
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
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                        {row.bestScore}/{row.totalQuestions} ({row.bestPercentage}%)
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {row.averagePercentage}%
                      </td>
                      {scope === 'overall' && (
                        <>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            {row.biologyAvg !== null && row.biologyAvg !== undefined ? `${row.biologyAvg}%` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-sky-700">
                            {row.chemistryAvg !== null && row.chemistryAvg !== undefined ? `${row.chemistryAvg}%` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-indigo-700">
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
