import React, { useMemo, useState } from 'react';
import { Atom, BookOpen, Box, CheckCircle2, Dna, Network, Play, Zap } from 'lucide-react';
import { SYLLABUS_TOPICS } from '../data/syllabus.ts';
import type { AppSettings, Bio3DModelId, ScienceSection, SyllabusTopic } from '../types.ts';
import { MindMapViewer } from './MindMapViewer.tsx';

interface StudyHubProps {
  appSettings?: AppSettings;
  isTeacher?: boolean;
  onOpen3DModel: (modelId: Bio3DModelId) => void;
  onLaunchQuiz: (section: ScienceSection, topicId: string) => void;
}

const SECTION_META: Record<
  ScienceSection,
  {
    label: string;
    range: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    buttonBg: string;
  }
> = {
  biology: {
    label: 'Biology',
    range: 'Topics 1–12',
    icon: Dna,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-600',
    buttonBg: 'bg-emerald-700 hover:bg-emerald-800',
  },
  chemistry: {
    label: 'Chemistry',
    range: 'Topics 13–22',
    icon: Atom,
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
    accentBorder: 'border-sky-600',
    buttonBg: 'bg-sky-700 hover:bg-sky-800',
  },
  physics: {
    label: 'Physics',
    range: 'Topics 23–27',
    icon: Zap,
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    accentBorder: 'border-indigo-600',
    buttonBg: 'bg-indigo-700 hover:bg-indigo-800',
  },
};

export const StudyHub: React.FC<StudyHubProps> = ({
  appSettings,
  isTeacher = false,
  onOpen3DModel,
  onLaunchQuiz,
}) => {
  const [activeSection, setActiveSection] = useState<ScienceSection>('biology');
  const sectionTopics = useMemo(
    () => SYLLABUS_TOPICS.filter((t) => t.section === activeSection),
    [activeSection],
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>(sectionTopics[0]?.id || 'bio-1');
  const [viewMode, setViewMode] = useState<'notes' | 'mindmap'>('notes');
  const [diagramLoadError, setDiagramLoadError] = useState(false);

  const activeTopic: SyllabusTopic =
    sectionTopics.find((t) => t.id === selectedTopicId) || sectionTopics[0];
  const meta = SECTION_META[activeSection];

  const isSectionQuizLocked =
    !isTeacher &&
    appSettings !== undefined &&
    (!appSettings.quizzesEnabled ||
      (activeSection === 'biology' && !appSettings.biologyEnabled) ||
      (activeSection === 'chemistry' && !appSettings.chemistryEnabled) ||
      (activeSection === 'physics' && !appSettings.physicsEnabled));

  const handleSelectSection = (section: ScienceSection) => {
    setActiveSection(section);
    const first = SYLLABUS_TOPICS.find((t) => t.section === section);
    if (first) setSelectedTopicId(first.id);
    setDiagramLoadError(false);
  };

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setDiagramLoadError(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {appSettings?.announcement && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900">
          <span className="font-semibold">Teacher Notice: </span>
          <span>{appSettings.announcement}</span>
        </div>
      )}
      {/* Strict 3-Section Separation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Syllabus Notes & Mind Maps
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Biology, Chemistry, and Physics are strictly separated according to Cambridge Combined Science 5129 (2029).
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 self-start">
          {(['biology', 'chemistry', 'physics'] as ScienceSection[]).map((sec) => {
            const sMeta = SECTION_META[sec];
            const Icon = sMeta.icon;
            const active = activeSection === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectSection(sec)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{sMeta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Topic Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className={`px-4 py-3 border-b border-slate-200 ${meta.accentBg} flex items-center justify-between`}>
            <span className={`font-display text-sm font-bold ${meta.accentText}`}>
              {meta.label} Syllabus
            </span>
            <span className="text-xs text-slate-600 font-mono">{meta.range}</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
            {sectionTopics.map((topic) => {
              const selected = topic.id === activeTopic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`w-full text-left px-4 py-3 transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                    selected ? 'bg-slate-50 font-semibold text-slate-900' : 'hover:bg-slate-50/70 text-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">
                        {String(topic.number).padStart(2, '0')}
                      </span>
                      <span className="text-sm truncate">{topic.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate font-normal">
                      {topic.subtopics.slice(0, 2).join(' · ')}
                    </p>
                  </div>
                  {topic.bio3dModelId && (
                    <span className="text-[11px] font-mono text-emerald-700 shrink-0 mt-0.5">
                      3D
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Topic Detail */}
        <section className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <p className={`text-xs font-medium ${meta.accentText}`}>
                  {meta.label} · Topic {activeTopic.number}
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                  {activeTopic.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1.5">
                  {activeTopic.subtopics.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeTopic.bio3dModelId && (
                  <button
                    type="button"
                    onClick={() => onOpen3DModel(activeTopic.bio3dModelId!)}
                    className="px-3.5 py-2 rounded-lg border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Box className="w-4 h-4" />
                    <span>Inspect 3D Model</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSectionQuizLocked}
                  onClick={() => onLaunchQuiz(activeSection, activeTopic.id)}
                  className={`px-3.5 py-2 rounded-lg text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${meta.buttonBg}`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isSectionQuizLocked ? 'Quiz Paused by Teacher' : 'Quiz This Topic'}</span>
                </button>
              </div>
            </div>

            {/* Study View Toggle: Short Bullet Notes vs Interactive Mind Map */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('notes')}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border cursor-pointer ${
                  viewMode === 'notes'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Short Bullet Notes</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('mindmap')}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border cursor-pointer ${
                  viewMode === 'mindmap'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Network className="w-4 h-4" />
                <span>Interactive Mind Map</span>
              </button>
            </div>

            {viewMode === 'notes' ? (
              <div className="space-y-6">
                {activeTopic.diagramImage && !diagramLoadError && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                    <div className="aspect-[16/9] max-h-72 w-full overflow-hidden">
                      <img
                        src={activeTopic.diagramImage}
                        alt={`${activeTopic.title} reference diagram`}
                        referrerPolicy="no-referrer"
                        onError={() => setDiagramLoadError(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-4">
                      <span className="text-xs text-slate-600">
                        Syllabus reference diagram for {activeTopic.title}
                      </span>
                      {activeTopic.bio3dModelId && (
                        <button
                          type="button"
                          onClick={() => onOpen3DModel(activeTopic.bio3dModelId!)}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                        >
                          Rotate in 360° 3D View →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  {activeTopic.bulletNotes.map((group) => (
                    <div
                      key={group.heading}
                      className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5"
                    >
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {group.heading}
                      </h3>
                      <ul className="space-y-2">
                        {group.points.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed">
                            <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {activeTopic.keyEquationsOrTests && activeTopic.keyEquationsOrTests.length > 0 && (
                  <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Key Formulae, Tests & Exam Definitions
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {activeTopic.keyEquationsOrTests.map((eq, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800"
                        >
                          {eq}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <MindMapViewer
                key={activeTopic.id}
                section={activeSection}
                centralTitle={activeTopic.mindMap.centralTitle}
                branches={activeTopic.mindMap.branches}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
