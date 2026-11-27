import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { MindMapBranch, MindMapChildNode, ScienceSection } from '../types.ts';

interface MindMapViewerProps {
  section: ScienceSection;
  centralTitle: string;
  branches: MindMapBranch[];
}

const SECTION_ACCENTS: Record<ScienceSection, { ring: string; bg: string; text: string; stroke: string; branchBg: string }> = {
  biology: {
    ring: 'border-emerald-600',
    bg: 'bg-emerald-700',
    text: 'text-emerald-800',
    stroke: '#059669',
    branchBg: 'bg-emerald-50 border-emerald-200',
  },
  chemistry: {
    ring: 'border-sky-600',
    bg: 'bg-sky-700',
    text: 'text-sky-800',
    stroke: '#0284c7',
    branchBg: 'bg-sky-50 border-sky-200',
  },
  physics: {
    ring: 'border-indigo-600',
    bg: 'bg-indigo-700',
    text: 'text-indigo-800',
    stroke: '#4f46e5',
    branchBg: 'bg-indigo-50 border-indigo-200',
  },
};

export const MindMapViewer: React.FC<MindMapViewerProps> = ({ section, centralTitle, branches }) => {
  const accent = SECTION_ACCENTS[section];
  const [zoom, setZoom] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const b of branches) initial[b.id] = true;
    return initial;
  });
  const [selectedNode, setSelectedNode] = useState<{ title: string; detail: string } | null>(() => {
    const firstBranch = branches[0];
    if (!firstBranch) return null;
    const firstChild = firstBranch.children[0];
    return firstChild
      ? { title: firstChild.label, detail: firstChild.detail }
      : { title: firstBranch.title, detail: firstBranch.summary };
  });

  const toggleBranch = (branch: MindMapBranch) => {
    setExpandedIds((prev) => ({ ...prev, [branch.id]: !prev[branch.id] }));
    setSelectedNode({ title: branch.title, detail: branch.summary });
  };

  const selectChild = (child: MindMapChildNode) => {
    setSelectedNode({ title: child.label, detail: child.detail });
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const b of branches) next[b.id] = true;
    setExpandedIds(next);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Interactive Syllabus Mind Map</span>
          <span aria-hidden="true">·</span>
          <span>Click any branch or node to inspect notes</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-600 px-1.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
            title="Reset zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={expandAll}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expand All</span>
          </button>
        </div>
      </div>

      {/* Mind Map Canvas */}
      <div className="p-6 overflow-x-auto bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px]">
        <div
          className="min-w-[680px] transition-transform duration-150 origin-top-left"
          style={{ transform: `scale(${zoom})` }}
        >
          <div className="flex items-center gap-8">
            {/* Root Node */}
            <div className="shrink-0">
              <div className={`${accent.bg} text-white px-5 py-4 rounded-xl shadow-sm max-w-[200px]`}>
                <p className="text-[11px] uppercase tracking-wider opacity-80 font-mono">
                  {section}
                </p>
                <h4 className="font-display text-base font-bold mt-0.5 leading-snug">
                  {centralTitle}
                </h4>
              </div>
            </div>

            {/* Connector & Branches */}
            <div className="flex-1 space-y-5 relative">
              {branches.map((branch) => {
                const isExpanded = Boolean(expandedIds[branch.id]);
                return (
                  <div key={branch.id} className="flex items-start gap-5">
                    {/* Horizontal branch line */}
                    <div className="flex items-center mt-5 shrink-0">
                      <div className="w-8 h-0.5" style={{ backgroundColor: accent.stroke }} />
                    </div>

                    {/* Branch Card */}
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-start gap-4">
                      <button
                        type="button"
                        onClick={() => toggleBranch(branch)}
                        className={`text-left px-4 py-3 rounded-xl border ${accent.branchBg} hover:shadow-sm transition-shadow sm:w-60 shrink-0 cursor-pointer`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-display text-sm font-semibold ${accent.text}`}>
                            {branch.title}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{branch.summary}</p>
                      </button>

                      {/* Child Concept Nodes */}
                      {isExpanded && (
                        <div className="flex-1 space-y-2.5 border-l border-slate-300 pl-4">
                          {branch.children.map((child) => {
                            const active = selectedNode?.title === child.label;
                            return (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => selectChild(child)}
                                className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                                  active
                                    ? `${accent.ring} bg-white shadow-sm ring-1 ring-inset ring-slate-200`
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                              >
                                <p className="text-sm font-semibold text-slate-900">{child.label}</p>
                                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                                  {child.detail}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Node Detail Bar */}
      {selectedNode && (
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-slate-900">{selectedNode.title}: </span>
            <span className="text-xs text-slate-600">{selectedNode.detail}</span>
          </div>
        </div>
      )}
    </div>
  );
};
