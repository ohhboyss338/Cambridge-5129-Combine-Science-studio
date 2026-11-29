import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileEdit,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { SYLLABUS_TOPICS } from '../data/syllabus.ts';
import {
  clearStudentAttemptsByAdmin,
  deleteAttemptByAdmin,
  deleteStudentByAdmin,
  fetchAllAttemptsForAdmin,
  fetchAllStudentsForAdmin,
  resetStudentSeenQuestions,
  saveAppSettings,
  updateStudentByAdmin,
  type AdminAttemptRecord,
  type AdminStudentRecord,
} from '../services/adminService.ts';
import type { AppSettings, ScienceSection, StudentProfile } from '../types.ts';
import { QuestionManager } from './QuestionManager.tsx';

interface AdminPanelProps {
  teacher: StudentProfile;
  settings: AppSettings;
  onSettingsUpdated: (next: AppSettings) => void;
}

type AdminSubTab = 'controls' | 'questions' | 'completion' | 'students' | 'attempts';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  teacher,
  settings,
  onSettingsUpdated,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<AdminSubTab>('controls');
  const [draftSettings, setDraftSettings] = useState<AppSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [attempts, setAttempts] = useState<AdminAttemptRecord[]>([]);
  const [loadingLists, setLoadingLists] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Completion tracker filters
  const [completionClass, setCompletionClass] = useState<string>('all');
  const [completionScope, setCompletionScope] = useState<string>('any');
  const [completionStatus, setCompletionStatus] = useState<'all' | 'done' | 'not_done'>('all');

  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editClass, setEditClass] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);
  const [confirmClearStudentRankingId, setConfirmClearStudentRankingId] = useState<string | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const loadRosterAndAttempts = async () => {
    setLoadingLists(true);
    setErrorMessage('');
    try {
      const [sList, aList] = await Promise.all([
        fetchAllStudentsForAdmin(),
        fetchAllAttemptsForAdmin(),
      ]);
      setStudents(sList);
      setAttempts(aList);
    } catch {
      setErrorMessage('Unable to load student roster or quiz attempts from Firestore.');
    } finally {
      setLoadingLists(false);
    }
  };

  useEffect(() => {
    void loadRosterAndAttempts();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      const saved = await saveAppSettings(teacher.id, draftSettings);
      onSettingsUpdated(saved);
      setStatusMessage('All studio controls saved and applied live across student accounts.');
    } catch {
      setErrorMessage('Failed to save studio controls. Please try again.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveStudentEdit = async (studentId: string) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await updateStudentByAdmin(studentId, { name: editName, className: editClass });
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId ? { ...s, name: editName.trim(), className: editClass.trim() } : s,
        ),
      );
      setEditingStudentId(null);
      setStatusMessage('Student name and class updated.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update student.');
    }
  };

  const handleResetPool = async (studentId: string) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await resetStudentSeenQuestions(studentId);
      setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, seenCount: 0 } : s)));
      setStatusMessage('Student unseen-question pool reset.');
    } catch {
      setErrorMessage('Failed to reset student question history.');
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await deleteStudentByAdmin(studentId);
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      setConfirmDeleteStudentId(null);
      setStatusMessage('Student profile removed.');
    } catch {
      setErrorMessage('Failed to remove student profile.');
    }
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await deleteAttemptByAdmin(attemptId);
      setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      setConfirmDeleteAttemptId(null);
      setStatusMessage('Quiz attempt deleted from rankings.');
    } catch {
      setErrorMessage('Failed to delete quiz attempt.');
    }
  };

  const handleClearStudentRanking = async (studentId: string, studentName: string) => {
    setErrorMessage('');
    setStatusMessage('');
    const idsToDelete = attempts.filter((a) => a.studentId === studentId).map((a) => a.id);
    if (idsToDelete.length === 0) return;
    try {
      await clearStudentAttemptsByAdmin(idsToDelete);
      setAttempts((prev) => prev.filter((a) => a.studentId !== studentId));
      setConfirmClearStudentRankingId(null);
      setStatusMessage(`Cleared ${idsToDelete.length} ranking attempt(s) for ${studentName}.`);
    } catch {
      setErrorMessage('Failed to clear student ranking attempts.');
    }
  };

  const classesList = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))).sort(),
    [students],
  );

  // Build Student Completion Matrix
  const completionRows = useMemo(() => {
    const byStudent = new Map<string, AdminAttemptRecord[]>();
    for (const a of attempts) {
      const list = byStudent.get(a.studentId) || [];
      list.push(a);
      byStudent.set(a.studentId, list);
    }

    return students
      .map((s) => {
        const allForStudent = byStudent.get(s.id) || [];
        const bioCount = allForStudent.filter((a) => a.section === 'biology').length;
        const chemCount = allForStudent.filter((a) => a.section === 'chemistry').length;
        const physCount = allForStudent.filter((a) => a.section === 'physics').length;

        let scoped = allForStudent;
        if (
          completionScope === 'biology' ||
          completionScope === 'chemistry' ||
          completionScope === 'physics'
        ) {
          scoped = allForStudent.filter((a) => a.section === (completionScope as ScienceSection));
        } else if (completionScope !== 'any') {
          scoped = allForStudent.filter((a) => a.topicId === completionScope);
        }

        const completed = scoped.length > 0;
        const avgPct = completed
          ? Math.round(scoped.reduce((sum, a) => sum + a.percentage, 0) / scoped.length)
          : null;
        const bestPct = completed ? Math.max(...scoped.map((a) => a.percentage)) : null;

        return {
          student: s,
          completed,
          scopedCount: scoped.length,
          totalCount: allForStudent.length,
          bioCount,
          chemCount,
          physCount,
          avgPct,
          bestPct,
          lastDate: scoped[0]?.createdAtIso || '',
        };
      })
      .filter((row) => {
        if (completionClass !== 'all' && row.student.className !== completionClass) return false;
        if (completionStatus === 'done' && !row.completed) return false;
        if (completionStatus === 'not_done' && row.completed) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          return (
            row.student.name.toLowerCase().includes(q) ||
            row.student.className.toLowerCase().includes(q) ||
            row.student.email.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [students, attempts, completionClass, completionScope, completionStatus, searchTerm]);

  const doneCount = completionRows.filter((r) => r.completed).length;
  const notDoneCount = completionRows.length - doneCount;
  const completionRate =
    completionRows.length > 0 ? Math.round((doneCount / completionRows.length) * 100) : 0;

  // Ranking moderation summary per student
  const studentRankingRows = useMemo(() => {
    const byStudent = new Map<string, AdminAttemptRecord[]>();
    for (const a of attempts) {
      const list = byStudent.get(a.studentId) || [];
      list.push(a);
      byStudent.set(a.studentId, list);
    }

    return Array.from(byStudent.entries())
      .map(([studentId, list]) => {
        const latest = list[0];
        const avg = Math.round(list.reduce((s, a) => s + a.percentage, 0) / list.length);
        const best = Math.max(...list.map((a) => a.percentage));
        return {
          studentId,
          name: latest.studentName,
          className: latest.className,
          count: list.length,
          avg,
          best,
        };
      })
      .filter((r) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return r.name.toLowerCase().includes(q) || r.className.toLowerCase().includes(q);
      })
      .sort((a, b) => b.avg - a.avg || b.best - a.best);
  }, [attempts, searchTerm]);

  const handleExportCompletionCsv = () => {
    const header = ['Student Name', 'Class', 'Email', 'Status', 'Matching Quizzes', 'Average %', 'Best %', 'Biology Done', 'Chemistry Done', 'Physics Done'];
    const lines = completionRows.map((r) => [
      `"${r.student.name.replace(/"/g, '""')}"`,
      `"${r.student.className.replace(/"/g, '""')}"`,
      `"${r.student.email.replace(/"/g, '""')}"`,
      r.completed ? 'Completed' : 'Not Done',
      String(r.scopedCount),
      r.avgPct !== null ? `${r.avgPct}%` : '-',
      r.bestPct !== null ? `${r.bestPct}%` : '-',
      String(r.bioCount),
      String(r.chemCount),
      String(r.physCount),
    ].join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cambridge-5129-completion-${completionScope}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredStudents = students.filter((s) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  const filteredAttempts = attempts.filter((a) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      a.studentName.toLowerCase().includes(q) ||
      a.className.toLowerCase().includes(q) ||
      a.section.toLowerCase().includes(q)
    );
  });

  const subTabs: { id: AdminSubTab; label: string; icon: typeof Sliders }[] = [
    { id: 'controls', label: 'Whole-App Controls', icon: Sliders },
    { id: 'questions', label: 'Modify Questions', icon: FileEdit },
    { id: 'completion', label: `Student Check (${students.length})`, icon: ClipboardCheck },
    { id: 'students', label: `Student Roster`, icon: Users },
    { id: 'attempts', label: `Rankings & Attempts (${attempts.length})`, icon: Trophy },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Teacher Admin Control Center</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1">
            Control Studio, Questions, Progress & Rankings
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Signed in as Teacher Admin {teacher.name}. Every toggle and question edit applies live for all students.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRosterAndAttempts}
          disabled={loadingLists}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 self-start cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLists ? 'animate-spin' : ''}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Tab 1: Whole-App Controls */}
      {activeSubTab === 'controls' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Quiz Rules & Teacher Notice
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cfg-duration" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Timer per 10 Questions (Auto-scales up to 55 Qs)
                  </label>
                  <select
                    id="cfg-duration"
                    value={draftSettings.secondsPer10Questions}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        secondsPer10Questions: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value={120}>2 min per 10 questions (12s / Q)</option>
                    <option value={180}>3 min per 10 questions (18s / Q)</option>
                    <option value={240}>4 min per 10 questions (24s / Q)</option>
                    <option value={300}>5 min per 10 questions (Standard · 30s / Q)</option>
                    <option value={360}>6 min per 10 questions (36s / Q)</option>
                    <option value={480}>8 min per 10 questions (48s / Q)</option>
                    <option value={600}>10 min per 10 questions (60s / Q)</option>
                    <option value={900}>15 min per 10 questions (90s / Q)</option>
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1 font-mono">
                    Example: 10 Qs = {Math.round(draftSettings.secondsPer10Questions / 60)}m · 30 Qs = {Math.round((draftSettings.secondsPer10Questions * 3) / 60)}m · 55 Qs = {((draftSettings.secondsPer10Questions * 5.5) / 60).toFixed(1)}m
                  </p>
                </div>

                <div>
                  <label htmlFor="cfg-count" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Default Questions Per Quiz (10–55)
                  </label>
                  <select
                    id="cfg-count"
                    value={draftSettings.questionsPerQuiz}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, questionsPerQuiz: Number(e.target.value) }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value={10}>10 Questions (5 min standard)</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                    <option value={30}>30 Questions</option>
                    <option value={40}>40 Questions</option>
                    <option value={50}>50 Questions</option>
                    <option value={55}>55 Questions (Maximum)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cfg-announcement" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Teacher Notice Banner (Shown Across Student Studio)
                </label>
                <textarea
                  id="cfg-announcement"
                  rows={3}
                  maxLength={280}
                  value={draftSettings.announcement}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, announcement: e.target.value }))
                  }
                  placeholder="Write an instruction or quiz reminder for your students..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                  {draftSettings.announcement.length}/280 characters
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Science Section Availability
                </h3>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { key: 'biologyEnabled', label: 'Biology (1–12)', color: 'border-emerald-200 bg-emerald-50/70' },
                      { key: 'chemistryEnabled', label: 'Chemistry (13–22)', color: 'border-sky-200 bg-sky-50/70' },
                      { key: 'physicsEnabled', label: 'Physics (23–27)', color: 'border-indigo-200 bg-indigo-50/70' },
                    ] as const
                  ).map((sec) => (
                    <label
                      key={sec.key}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer ${sec.color}`}
                    >
                      <input
                        type="checkbox"
                        checked={draftSettings[sec.key]}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, [sec.key]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-slate-900"
                      />
                      <span className="text-xs font-semibold text-slate-900">{sec.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Whole-App Feature Controls (Student Access)
                </h2>
              </div>

              <div className="space-y-2.5">
                {(
                  [
                    { key: 'requireNotesBeforeQuiz', label: 'Require Reading Notes & Mind Map First', desc: 'Students must read and confirm the topic mind map notes before answering its quiz.' },
                    { key: 'studyHubEnabled', label: 'Study Hub (Notes & Mind Maps)', desc: 'Allow students to read syllabus bullet notes and interactive mind maps.' },
                    { key: 'bio3dEnabled', label: '3D Biology Models Viewer', desc: 'Allow students to open and rotate the 7 interactive 3D Biology structures.' },
                    { key: 'quizzesEnabled', label: 'Classic Quizzes (10–55 Qs)', desc: 'Allow students to start randomized 10–55 question Classic Quizzes.' },
                    { key: 'gamesEnabled', label: '5 Combined Science Games', desc: 'Allow students to play Diagram Fill-in-Blank, Memory Flip, 60s Blitz, Pathway Builder & Classifier.' },
                    { key: 'allowRetry', label: 'Second-Chance Wrong Answer Retry', desc: 'Show retry button after quiz submission so students can correct mistakes.' },
                    { key: 'showRankings', label: 'Student Rankings Leaderboard', desc: 'Display or lock the class & topic rankings board for students.' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draftSettings[item.key]}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving Controls...' : 'Save Whole-App Controls'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Question Bank Editor */}
      {activeSubTab === 'questions' && <QuestionManager adminUid={teacher.id} />}

      {/* Tab 3: Student Completion Tracker (Did they do it or not?) */}
      {activeSubTab === 'completion' && (
        <div className="space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">Filtered Students</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {completionRows.length}
              </p>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
              <p className="text-xs font-medium text-emerald-800">Completed Quiz</p>
              <p className="font-display text-2xl font-bold text-emerald-900 mt-1 tabular-nums">
                {doneCount}
              </p>
            </div>
            <div className="bg-red-50/70 border border-red-200 rounded-xl p-4">
              <p className="text-xs font-medium text-red-800">Not Done Yet</p>
              <p className="font-display text-2xl font-bold text-red-900 mt-1 tabular-nums">
                {notDoneCount}
              </p>
            </div>
            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4">
              <p className="text-xs font-medium text-sky-800">Completion Rate</p>
              <p className="font-display text-2xl font-bold text-sky-900 mt-1 tabular-nums">
                {completionRate}%
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={completionScope}
                  onChange={(e) => setCompletionScope(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-medium"
                >
                  <option value="any">Check: Any Syllabus Quiz</option>
                  <option value="biology">Check: Biology Section</option>
                  <option value="chemistry">Check: Chemistry Section</option>
                  <option value="physics">Check: Physics Section</option>
                  {SYLLABUS_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      Topic {t.number}: {t.title}
                    </option>
                  ))}
                </select>

                <select
                  value={completionClass}
                  onChange={(e) => setCompletionClass(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="all">All Classes</option>
                  {classesList.map((cls) => (
                    <option key={cls} value={cls}>
                      Class: {cls}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'done', label: 'Done' },
                      { id: 'not_done', label: 'Not Done' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCompletionStatus(st.id)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        completionStatus === st.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student..."
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-48"
                />
                <button
                  type="button"
                  onClick={handleExportCompletionCsv}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {completionRows.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No students match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Biology</th>
                      <th className="py-3 px-4 text-right">Chemistry</th>
                      <th className="py-3 px-4 text-right">Physics</th>
                      <th className="py-3 px-4 text-right">Avg %</th>
                      <th className="py-3 px-4 text-right">Best %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {completionRows.map((row) => (
                      <tr key={row.student.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{row.student.name}</p>
                          <p className="text-xs text-slate-500">{row.student.email}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{row.student.className}</td>
                        <td className="py-3 px-4">
                          {row.completed ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>Done ({row.scopedCount})</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <XCircle className="w-4 h-4 shrink-0" />
                              <span>Not Done</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-emerald-700 font-semibold">
                          {row.bioCount > 0 ? `${row.bioCount} done` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-sky-700 font-semibold">
                          {row.chemCount > 0 ? `${row.chemCount} done` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-indigo-700 font-semibold">
                          {row.physCount > 0 ? `${row.physCount} done` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                          {row.avgPct !== null ? `${row.avgPct}%` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.bestPct !== null ? `${row.bestPct}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Student Roster */}
      {activeSubTab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
            <span className="text-sm font-semibold text-slate-900">Registered Student Roster</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, class, or email..."
              className="px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg w-full sm:w-64"
            />
          </div>

          {filteredStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No student profiles found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Class</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4 text-right">Questions Seen</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => {
                    const isEditing = editingStudentId === s.id;
                    const confirmingDelete = confirmDeleteStudentId === s.id;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md w-full"
                            />
                          ) : (
                            <span className="font-medium text-slate-900">{s.name}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editClass}
                              onChange={(e) => setEditClass(e.target.value)}
                              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md w-32"
                            />
                          ) : (
                            <span className="text-slate-600">{s.className}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">{s.email}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                          {s.seenCount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSaveStudentEdit(s.id)}
                                  className="px-2.5 py-1 rounded bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingStudentId(null)}
                                  className="px-2.5 py-1 rounded border border-slate-300 text-xs text-slate-700 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStudentId(s.id);
                                    setEditName(s.name);
                                    setEditClass(s.className);
                                  }}
                                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                  title="Edit name/class"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResetPool(s.id)}
                                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                  title="Reset unseen question pool"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                                {confirmingDelete ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteStudent(s.id)}
                                    className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteStudentId(s.id)}
                                    className="p-1.5 rounded border border-red-200 hover:bg-red-50 text-red-700 cursor-pointer"
                                    title="Remove student record"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Rankings Admin & Attempt Moderation */}
      {activeSubTab === 'attempts' && (
        <div className="space-y-6">
          {/* Student Ranking Summary Moderation */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Leaderboard Ranking Moderation (Per Student)
                </h3>
                <p className="text-xs text-slate-500">
                  Reset a student’s ranking score by clearing their recorded attempts.
                </p>
              </div>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by student, class, or section..."
                className="px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg w-full sm:w-64"
              />
            </div>

            {studentRankingRows.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No ranked students yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4 text-right">Quizzes</th>
                      <th className="py-3 px-4 text-right">Avg %</th>
                      <th className="py-3 px-4 text-right">Best %</th>
                      <th className="py-3 px-4 text-right">Ranking Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentRankingRows.map((r, idx) => (
                      <tr key={r.studentId} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-800">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{r.name}</td>
                        <td className="py-3 px-4 text-slate-600">{r.className}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.count}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                          {r.avg}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {r.best}%
                        </td>
                        <td className="py-3 px-4 text-right">
                          {confirmClearStudentRankingId === r.studentId ? (
                            <button
                              type="button"
                              onClick={() => handleClearStudentRanking(r.studentId, r.name)}
                              className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Reset Ranking
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearStudentRankingId(r.studentId)}
                              className="px-2.5 py-1 rounded border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                            >
                              Reset Ranking
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Individual Attempts Log */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <span className="text-sm font-semibold text-slate-900">Individual Submitted Attempts</span>
            </div>

            {filteredAttempts.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No quiz attempts recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Topic</th>
                      <th className="py-3 px-4">Format</th>
                      <th className="py-3 px-4 text-right">Score</th>
                      <th className="py-3 px-4 text-right">Time</th>
                      <th className="py-3 px-4 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttempts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-medium text-slate-900">{a.studentName}</td>
                        <td className="py-3 px-4 text-slate-600">{a.className}</td>
                        <td className="py-3 px-4 capitalize text-slate-700">{a.section}</td>
                        <td className="py-3 px-4 text-xs text-slate-500 font-mono">{a.topicId}</td>
                        <td className="py-3 px-4 uppercase text-xs font-mono text-slate-500">{a.format}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {a.score}/{a.total} ({a.percentage}%)
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                          {a.elapsedSeconds}s
                        </td>
                        <td className="py-3 px-4 text-right">
                          {confirmDeleteAttemptId === a.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteAttempt(a.id)}
                              className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAttemptId(a.id)}
                              className="p-1.5 rounded border border-red-200 hover:bg-red-50 text-red-700 cursor-pointer"
                              title="Delete attempt"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
