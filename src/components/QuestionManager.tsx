import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { SYLLABUS_TOPICS } from '../data/syllabus.ts';
import {
  buildDefaultDiagramForSection,
  deleteOrResetQuestionOverride,
  getMergedQuestionBank,
  saveQuestionOverride,
} from '../services/questionAdminService.ts';
import type { ManagedQuizQuestion, QuestionFormat, ScienceSection } from '../types.ts';

interface QuestionManagerProps {
  adminUid: string;
}

export const QuestionManager: React.FC<QuestionManagerProps> = ({ adminUid }) => {
  const [questions, setQuestions] = useState<ManagedQuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [sectionFilter, setSectionFilter] = useState<'all' | ScienceSection>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | QuestionFormat>('all');
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Editor modal/panel state
  const [editing, setEditing] = useState<ManagedQuizQuestion | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable form state
  const [formSection, setFormSection] = useState<ScienceSection>('biology');
  const [formTopicId, setFormTopicId] = useState('bio-1');
  const [formFormat, setFormFormat] = useState<QuestionFormat>('mcq');
  const [formPrompt, setFormPrompt] = useState('');
  const [formExplanation, setFormExplanation] = useState('');
  const [formCaption, setFormCaption] = useState('');
  const [formOptions, setFormOptions] = useState<string[]>(['', '', '', '']);
  const [formCorrectOption, setFormCorrectOption] = useState('');
  const [formBlankSentence, setFormBlankSentence] = useState('');
  const [formAcceptedAnswers, setFormAcceptedAnswers] = useState('');
  const [formPairs, setFormPairs] = useState<{ left: string; right: string }[]>([
    { left: '', right: '' },
    { left: '', right: '' },
    { left: '', right: '' },
  ]);

  const loadQuestions = async () => {
    setLoading(true);
    setErrMsg('');
    try {
      const merged = await getMergedQuestionBank({ includeDisabled: true });
      setQuestions(merged);
    } catch {
      setErrMsg('Unable to load syllabus questions from Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuestions();
  }, []);

  const topicsForSection = useMemo(
    () => SYLLABUS_TOPICS.filter((t) => t.section === formSection),
    [formSection],
  );

  const openCreateNew = () => {
    const defaultSection: ScienceSection = sectionFilter === 'all' ? 'biology' : sectionFilter;
    const firstTopic = SYLLABUS_TOPICS.find((t) => t.section === defaultSection)!;
    const newId = `custom_${Date.now()}`;
    setEditing({
      id: newId,
      section: defaultSection,
      topicId: firstTopic.id,
      topicTitle: `Topic ${firstTopic.number}: ${firstTopic.title}`,
      format: 'mcq',
      prompt: '',
      explanation: '',
      diagram: buildDefaultDiagramForSection(defaultSection, ''),
      options: ['', '', '', ''],
      correctOption: '',
      disabled: false,
      isCustom: true,
    });
    setFormSection(defaultSection);
    setFormTopicId(firstTopic.id);
    setFormFormat('mcq');
    setFormPrompt('');
    setFormExplanation('');
    setFormCaption(`Cambridge 5129 ${defaultSection.charAt(0).toUpperCase() + defaultSection.slice(1)} Diagram`);
    setFormOptions(['', '', '', '']);
    setFormCorrectOption('');
    setFormBlankSentence('');
    setFormAcceptedAnswers('');
    setFormPairs([
      { left: '', right: '' },
      { left: '', right: '' },
      { left: '', right: '' },
    ]);
    setStatusMsg('');
    setErrMsg('');
  };

  const openEditQuestion = (q: ManagedQuizQuestion) => {
    setEditing(q);
    setFormSection(q.section);
    setFormTopicId(q.topicId);
    setFormFormat(q.format);
    setFormPrompt(q.prompt);
    setFormExplanation(q.explanation);
    setFormCaption(q.diagram.caption || '');
    const opts = q.options && q.options.length > 0 ? [...q.options] : ['', '', '', ''];
    while (opts.length < 4) opts.push('');
    setFormOptions(opts.slice(0, 6));
    setFormCorrectOption(q.correctOption || opts[0] || '');
    setFormBlankSentence(q.blankSentence || '');
    setFormAcceptedAnswers((q.acceptedAnswers || []).join(', '));
    const pairs = q.matchPairs && q.matchPairs.length > 0 ? [...q.matchPairs] : [
      { left: '', right: '' },
      { left: '', right: '' },
      { left: '', right: '' },
    ];
    setFormPairs(pairs);
    setStatusMsg('');
    setErrMsg('');
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrMsg('');
    setStatusMsg('');

    try {
      const topicMeta = SYLLABUS_TOPICS.find((t) => t.id === formTopicId);
      const topicTitle = topicMeta ? `Topic ${topicMeta.number}: ${topicMeta.title}` : editing.topicTitle;

      const updated: ManagedQuizQuestion = {
        ...editing,
        section: formSection,
        topicId: formTopicId,
        topicTitle,
        format: formFormat,
        prompt: formPrompt,
        explanation: formExplanation,
        diagram: editing.isCustom
          ? buildDefaultDiagramForSection(formSection, formCaption)
          : { ...editing.diagram, caption: formCaption },
      };

      if (formFormat === 'mcq') {
        const cleanOpts = formOptions.map((o) => o.trim()).filter(Boolean);
        updated.options = cleanOpts;
        updated.correctOption = formCorrectOption.trim() || cleanOpts[0] || '';
      } else if (formFormat === 'fill') {
        updated.blankSentence = formBlankSentence.trim() || formPrompt.trim();
        updated.acceptedAnswers = formAcceptedAnswers
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (formFormat === 'matching') {
        updated.matchPairs = formPairs.filter((p) => p.left.trim() && p.right.trim());
      }

      const saved = await saveQuestionOverride(adminUid, updated);
      setQuestions((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });
      setEditing(null);
      setStatusMsg(editing.isCustom ? 'Custom question added to live quiz pool.' : 'Question updated in live quiz pool.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDisable = async (q: ManagedQuizQuestion) => {
    setErrMsg('');
    setStatusMsg('');
    try {
      const next = { ...q, disabled: !q.disabled };
      const saved = await saveQuestionOverride(adminUid, next);
      setQuestions((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      setStatusMsg(saved.disabled ? 'Question paused from student quizzes.' : 'Question re-enabled in student quizzes.');
    } catch {
      setErrMsg('Unable to update question status.');
    }
  };

  const handleResetOrDelete = async (q: ManagedQuizQuestion) => {
    setErrMsg('');
    setStatusMsg('');
    try {
      await deleteOrResetQuestionOverride(q.id);
      await loadQuestions();
      setStatusMsg(q.isCustom ? 'Custom question deleted.' : 'Question restored to syllabus default.');
    } catch {
      setErrMsg('Unable to remove or reset question.');
    }
  };

  const filtered = questions.filter((q) => {
    if (sectionFilter !== 'all' && q.section !== sectionFilter) return false;
    if (formatFilter !== 'all' && q.format !== formatFilter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      return (
        q.prompt.toLowerCase().includes(s) ||
        q.topicTitle.toLowerCase().includes(s) ||
        q.id.toLowerCase().includes(s)
      );
    }
    return true;
  });

  const activeCount = questions.filter((q) => !q.disabled).length;
  const modifiedCount = questions.filter((q) => q.isModified || q.isCustom).length;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Syllabus Question Bank Editor
          </h2>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            {activeCount} active · {questions.length - activeCount} paused · {modifiedCount} teacher-edited/custom
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateNew}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 self-start cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Question</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errMsg}
        </div>
      )}

      {/* Editor Panel when editing/creating */}
      {editing && (
        <form onSubmit={handleSaveEditor} className="bg-white border border-indigo-200 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editing.isCustom ? 'Create New Syllabus Question' : `Modify Question (${editing.id})`}
              </h3>
              <p className="text-xs text-slate-500">
                Changes save to Firestore and take effect immediately in student quizzes and 60s Blitz.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Section</label>
              <select
                value={formSection}
                onChange={(e) => {
                  const nextSec = e.target.value as ScienceSection;
                  setFormSection(nextSec);
                  const first = SYLLABUS_TOPICS.find((t) => t.section === nextSec);
                  if (first) setFormTopicId(first.id);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="biology">Biology</option>
                <option value="chemistry">Chemistry</option>
                <option value="physics">Physics</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Topic</label>
              <select
                value={formTopicId}
                onChange={(e) => setFormTopicId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {topicsForSection.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number}. {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Format</label>
              <select
                value={formFormat}
                disabled={!editing.isCustom && editing.format === 'labelling'}
                onChange={(e) => setFormFormat(e.target.value as QuestionFormat)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100"
              >
                <option value="mcq">Multiple Choice</option>
                <option value="fill">Fill in the Blank</option>
                <option value="matching">Matching Pairs</option>
                {editing.format === 'labelling' && <option value="labelling">Diagram Labelling</option>}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Question Prompt</label>
            <textarea
              rows={2}
              required
              maxLength={600}
              value={formPrompt}
              onChange={(e) => setFormPrompt(e.target.value)}
              placeholder="Write the question prompt..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          {formFormat === 'mcq' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Answer Choices (Click radio button to mark the correct answer)
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                {formOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct-opt"
                      checked={opt.trim() !== '' && formCorrectOption === opt}
                      onChange={() => setFormCorrectOption(opt)}
                      className="h-4 w-4 text-emerald-600 cursor-pointer"
                      title="Mark as correct answer"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const val = e.target.value;
                        const wasCorrect = formCorrectOption === opt;
                        const nextOpts = [...formOptions];
                        nextOpts[idx] = val;
                        setFormOptions(nextOpts);
                        if (wasCorrect || !formCorrectOption) {
                          setFormCorrectOption(val);
                        }
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {formFormat === 'fill' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sentence with Blank (use _____)
                </label>
                <input
                  type="text"
                  required
                  value={formBlankSentence}
                  onChange={(e) => setFormBlankSentence(e.target.value)}
                  placeholder="Enter sentence with _____ for the missing word"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Accepted Answers (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={formAcceptedAnswers}
                  onChange={(e) => setFormAcceptedAnswers(e.target.value)}
                  placeholder="mitochondria, mitochondrion"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {formFormat === 'matching' && (
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">Matching Pairs</label>
              {formPairs.map((pair, idx) => (
                <div key={idx} className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pair.left}
                    onChange={(e) => {
                      const next = [...formPairs];
                      next[idx] = { ...pair, left: e.target.value };
                      setFormPairs(next);
                    }}
                    placeholder={`Left item ${idx + 1}`}
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={pair.right}
                    onChange={(e) => {
                      const next = [...formPairs];
                      next[idx] = { ...pair, right: e.target.value };
                      setFormPairs(next);
                    }}
                    placeholder={`Matching right item ${idx + 1}`}
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Diagram Caption</label>
              <input
                type="text"
                maxLength={240}
                value={formCaption}
                onChange={(e) => setFormCaption(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Correction Explanation</label>
              <input
                type="text"
                required
                maxLength={800}
                value={formExplanation}
                onChange={(e) => setFormExplanation(e.target.value)}
                placeholder="Explain why the correct answer is right..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Question'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter & List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'biology', 'chemistry', 'physics'] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer border ${
                  sectionFilter === sec
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sec}
              </button>
            ))}

            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'all' | QuestionFormat)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="all">All Formats</option>
              <option value="mcq">Multiple Choice</option>
              <option value="fill">Fill Blank</option>
              <option value="matching">Matching</option>
              <option value="labelling">Labelling</option>
            </select>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question prompt or topic..."
            className="px-3.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg w-full sm:w-64"
          />
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading syllabus question bank...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No matching questions found.</div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
            {filtered.map((q) => (
              <div
                key={q.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  q.disabled ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50/70'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold capitalize text-slate-800">{q.section}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topicTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase font-mono">{q.format}</span>
                    {q.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">Custom</span>
                      </>
                    )}
                    {q.isModified && !q.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-indigo-700 font-semibold">Modified</span>
                      </>
                    )}
                    {q.disabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 font-semibold">Paused</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 line-clamp-2">{q.prompt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditQuestion(q)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleDisable(q)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                    title={q.disabled ? 'Enable question' : 'Pause question'}
                  >
                    {q.disabled ? <Eye className="w-3.5 h-3.5 text-emerald-700" /> : <EyeOff className="w-3.5 h-3.5 text-amber-700" />}
                    <span>{q.disabled ? 'Enable' : 'Pause'}</span>
                  </button>
                  {(q.isModified || q.isCustom) && (
                    <button
                      type="button"
                      onClick={() => handleResetOrDelete(q)}
                      className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 cursor-pointer"
                      title={q.isCustom ? 'Delete custom question' : 'Reset to syllabus default'}
                    >
                      {q.isCustom ? <Trash2 className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
