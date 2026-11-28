import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import {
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
import type { AppSettings, StudentProfile } from '../types.ts';

interface AdminPanelProps {
  teacher: StudentProfile;
  settings: AppSettings;
  onSettingsUpdated: (next: AppSettings) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  teacher,
  settings,
  onSettingsUpdated,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'controls' | 'students' | 'attempts'>('controls');
  const [draftSettings, setDraftSettings] = useState<AppSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [attempts, setAttempts] = useState<AdminAttemptRecord[]>([]);
  const [loadingLists, setLoadingLists] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editClass, setEditClass] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);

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
      setStatusMessage('Studio controls saved and applied live for all students.');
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Teacher Admin Control Center</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            Manage Studio, Students & Quizzes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as Teacher Admin {teacher.name}. Changes apply immediately across student accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRosterAndAttempts}
          disabled={loadingLists}
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLists ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('controls')}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border cursor-pointer ${
            activeSubTab === 'controls'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>App Controls</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('students')}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border cursor-pointer ${
            activeSubTab === 'students'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Students ({students.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('attempts')}
          className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border cursor-pointer ${
            activeSubTab === 'attempts'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Quiz Attempts ({attempts.length})</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Tab 1: App Controls */}
      {activeSubTab === 'controls' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Quiz Configuration</h2>

              <div>
                <label htmlFor="cfg-duration" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Quiz Countdown Timer
                </label>
                <select
                  id="cfg-duration"
                  value={draftSettings.quizDurationSeconds}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, quizDurationSeconds: Number(e.target.value) }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value={180}>3 minutes (180s)</option>
                  <option value={300}>5 minutes (300s · Default)</option>
                  <option value={450}>7 minutes 30s (450s)</option>
                  <option value={600}>10 minutes (600s)</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-count" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Questions Per Quiz
                </label>
                <select
                  id="cfg-count"
                  value={draftSettings.questionsPerQuiz}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, questionsPerQuiz: Number(e.target.value) }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value={5}>5 Questions (Quick Check)</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions (Full Standard)</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-announcement" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Teacher Notice Banner (Shown to Students)
                </label>
                <textarea
                  id="cfg-announcement"
                  rows={3}
                  maxLength={280}
                  value={draftSettings.announcement}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, announcement: e.target.value }))
                  }
                  placeholder="e.g. Complete Topic 5 Biology Quiz before Friday 3 PM."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <p className="text-xs text-slate-400 mt-1">{draftSettings.announcement.length}/280 characters</p>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Access & Section Controls</h2>

              <div className="space-y-3">
                {(
                  [
                    { key: 'quizzesEnabled', label: 'Enable Quizzes for Students', desc: 'Uncheck to pause new quiz attempts across the studio.' },
                    { key: 'biologyEnabled', label: 'Biology Section Active (Topics 1–12)', desc: 'Allow students to launch Biology quizzes.' },
                    { key: 'chemistryEnabled', label: 'Chemistry Section Active (Topics 13–22)', desc: 'Allow students to launch Chemistry quizzes.' },
                    { key: 'physicsEnabled', label: 'Physics Section Active (Topics 23–27)', desc: 'Allow students to launch Physics quizzes.' },
                    { key: 'allowRetry', label: 'Allow Second-Chance Wrong Answer Retry', desc: 'Show retry button after submitting a quiz.' },
                    { key: 'showRankings', label: 'Show Leaderboard to Students', desc: 'Hide or display the class rankings tab for students.' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draftSettings[item.key]}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900"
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
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving Controls...' : 'Save App Controls'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Students */}
      {activeSubTab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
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

      {/* Tab 3: Quiz Attempts Moderation */}
      {activeSubTab === 'attempts' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
            <span className="text-sm font-semibold text-slate-900">Submitted Quiz Attempts</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by student, class, or section..."
              className="px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg w-full sm:w-64"
            />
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
                    <th className="py-3 px-4">Format</th>
                    <th className="py-3 px-4 text-right">Score</th>
                    <th className="py-3 px-4 text-right">Time</th>
                    <th className="py-3 px-4 text-right">Moderate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttempts.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-slate-900">{a.studentName}</td>
                      <td className="py-3 px-4 text-slate-600">{a.className}</td>
                      <td className="py-3 px-4 capitalize text-slate-700">{a.section}</td>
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
      )}
    </div>
  );
};
