import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { ALL_QUIZ_QUESTIONS } from '../data/quizBank.ts';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  DiagramPin,
  ManagedQuizQuestion,
  QuestionFormat,
  QuizDiagramSpec,
  QuizQuestion,
  ScienceSection,
} from '../types.ts';

interface FirestoreQuestionDoc {
  id: string;
  section: ScienceSection;
  topicId: string;
  topicTitle: string;
  format: QuestionFormat;
  prompt: string;
  explanation: string;
  disabled: boolean;
  isCustom: boolean;
  diagramType: QuizDiagramSpec['type'];
  diagramCaption: string;
  diagramImageUrl?: string;
  options?: string[];
  correctOption?: string;
  blankSentence?: string;
  acceptedAnswers?: string[];
  matchLeftItems?: string[];
  matchRightItems?: string[];
  labelBank?: string[];
  pins?: DiagramPin[];
  svgData?: Record<string, string | number>;
}

function docToQuestion(d: FirestoreQuestionDoc): ManagedQuizQuestion {
  const diagram: QuizDiagramSpec = {
    type: d.diagramType || 'svg_bonding',
    caption: d.diagramCaption || 'Syllabus Diagram',
    ...(d.diagramImageUrl ? { imageUrl: d.diagramImageUrl } : {}),
    ...(Array.isArray(d.pins) ? { pins: d.pins } : {}),
    ...(d.svgData ? { svgData: d.svgData } : {}),
  };

  const matchPairs =
    Array.isArray(d.matchLeftItems) && Array.isArray(d.matchRightItems)
      ? d.matchLeftItems.map((left, i) => ({
          left,
          right: d.matchRightItems![i] || '',
        }))
      : undefined;

  return {
    id: d.id,
    section: d.section,
    topicId: d.topicId,
    topicTitle: d.topicTitle,
    format: d.format,
    prompt: d.prompt,
    explanation: d.explanation,
    diagram,
    ...(Array.isArray(d.options) ? { options: d.options } : {}),
    ...(typeof d.correctOption === 'string' ? { correctOption: d.correctOption } : {}),
    ...(typeof d.blankSentence === 'string' ? { blankSentence: d.blankSentence } : {}),
    ...(Array.isArray(d.acceptedAnswers) ? { acceptedAnswers: d.acceptedAnswers } : {}),
    ...(matchPairs ? { matchPairs } : {}),
    ...(Array.isArray(d.labelBank) ? { labelBank: d.labelBank } : {}),
    disabled: Boolean(d.disabled),
    isCustom: Boolean(d.isCustom),
    isModified: !d.isCustom,
  };
}

export async function fetchQuestionOverrides(): Promise<Map<string, ManagedQuizQuestion>> {
  const path = 'questionBank';
  const map = new Map<string, ManagedQuizQuestion>();
  try {
    const snap = await getDocs(
      query(collection(db, path), where('section', 'in', ['biology', 'chemistry', 'physics'])),
    );
    snap.forEach((docSnap) => {
      const raw = docSnap.data() as Partial<FirestoreQuestionDoc>;
      if (
        typeof raw.id === 'string' &&
        typeof raw.section === 'string' &&
        typeof raw.prompt === 'string'
      ) {
        map.set(
          raw.id,
          docToQuestion({
            id: raw.id,
            section: raw.section as ScienceSection,
            topicId: String(raw.topicId || 'bio-1'),
            topicTitle: String(raw.topicTitle || 'Syllabus Topic'),
            format: (raw.format || 'mcq') as QuestionFormat,
            prompt: raw.prompt,
            explanation: String(raw.explanation || ''),
            disabled: Boolean(raw.disabled),
            isCustom: Boolean(raw.isCustom),
            diagramType: (raw.diagramType || 'svg_bonding') as QuizDiagramSpec['type'],
            diagramCaption: String(raw.diagramCaption || ''),
            diagramImageUrl: typeof raw.diagramImageUrl === 'string' ? raw.diagramImageUrl : undefined,
            options: Array.isArray(raw.options) ? raw.options.map(String) : undefined,
            correctOption: typeof raw.correctOption === 'string' ? raw.correctOption : undefined,
            blankSentence: typeof raw.blankSentence === 'string' ? raw.blankSentence : undefined,
            acceptedAnswers: Array.isArray(raw.acceptedAnswers) ? raw.acceptedAnswers.map(String) : undefined,
            matchLeftItems: Array.isArray(raw.matchLeftItems) ? raw.matchLeftItems.map(String) : undefined,
            matchRightItems: Array.isArray(raw.matchRightItems) ? raw.matchRightItems.map(String) : undefined,
            labelBank: Array.isArray(raw.labelBank) ? raw.labelBank.map(String) : undefined,
            pins: Array.isArray(raw.pins) ? (raw.pins as DiagramPin[]) : undefined,
            svgData: raw.svgData && typeof raw.svgData === 'object' ? raw.svgData : undefined,
          }),
        );
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
  return map;
}

export async function getMergedQuestionBank(options?: {
  includeDisabled?: boolean;
}): Promise<ManagedQuizQuestion[]> {
  let overrides = new Map<string, ManagedQuizQuestion>();
  try {
    overrides = await fetchQuestionOverrides();
  } catch {
    overrides = new Map();
  }

  const merged: ManagedQuizQuestion[] = [];
  const seenIds = new Set<string>();

  for (const base of ALL_QUIZ_QUESTIONS) {
    seenIds.add(base.id);
    const over = overrides.get(base.id);
    if (over) {
      if (!options?.includeDisabled && over.disabled) continue;
      merged.push(over);
    } else {
      merged.push({ ...base, disabled: false, isCustom: false, isModified: false });
    }
  }

  for (const [id, customQ] of overrides.entries()) {
    if (!seenIds.has(id)) {
      if (!options?.includeDisabled && customQ.disabled) continue;
      merged.push(customQ);
    }
  }

  return merged;
}

export async function saveQuestionOverride(
  adminUid: string,
  q: ManagedQuizQuestion,
): Promise<ManagedQuizQuestion> {
  const cleanId = q.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!cleanId) throw new Error('Invalid question ID.');

  const prompt = q.prompt.trim().slice(0, 600);
  const explanation = q.explanation.trim().slice(0, 800);
  if (!prompt || !explanation) {
    throw new Error('Question prompt and correction explanation are required.');
  }

  const payload: Record<string, unknown> = {
    id: cleanId,
    section: q.section,
    topicId: q.topicId.trim().slice(0, 32),
    topicTitle: q.topicTitle.trim().slice(0, 120),
    format: q.format,
    prompt,
    explanation,
    disabled: Boolean(q.disabled),
    isCustom: Boolean(q.isCustom),
    diagramType: q.diagram.type || 'svg_bonding',
    diagramCaption: (q.diagram.caption || 'Syllabus Diagram').trim().slice(0, 240),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  if (q.diagram.imageUrl) {
    payload.diagramImageUrl = q.diagram.imageUrl.trim().slice(0, 400);
  }
  if (q.diagram.pins && q.diagram.pins.length > 0) {
    payload.pins = q.diagram.pins.slice(0, 10).map((p) => ({
      number: Math.round(p.number),
      xPercent: Number(p.xPercent),
      yPercent: Number(p.yPercent),
      correctLabel: String(p.correctLabel).slice(0, 120),
    }));
  }
  if (q.diagram.svgData) {
    payload.svgData = q.diagram.svgData;
  }

  if (q.format === 'mcq') {
    const cleanOpts = (q.options || [])
      .map((o) => o.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, 6);
    if (cleanOpts.length < 2) {
      throw new Error('Multiple-choice questions require at least 2 options.');
    }
    const cleanCorrect = (q.correctOption || cleanOpts[0]).trim().slice(0, 240);
    payload.options = cleanOpts;
    payload.correctOption = cleanOpts.includes(cleanCorrect) ? cleanCorrect : cleanOpts[0];
  } else if (q.format === 'fill') {
    payload.blankSentence = (q.blankSentence || prompt).trim().slice(0, 400);
    const cleanAns = (q.acceptedAnswers || [])
      .map((a) => a.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 8);
    if (cleanAns.length === 0) {
      throw new Error('Fill-in-the-blank questions require at least 1 accepted answer.');
    }
    payload.acceptedAnswers = cleanAns;
  } else if (q.format === 'matching') {
    const pairs = (q.matchPairs || [])
      .filter((p) => p.left.trim() && p.right.trim())
      .slice(0, 6);
    if (pairs.length < 2) {
      throw new Error('Matching questions require at least 2 pairs.');
    }
    payload.matchLeftItems = pairs.map((p) => p.left.trim().slice(0, 200));
    payload.matchRightItems = pairs.map((p) => p.right.trim().slice(0, 200));
  } else if (q.format === 'labelling') {
    payload.labelBank = (q.labelBank || [])
      .map((l) => l.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 10);
  }

  const path = `questionBank/${cleanId}`;
  try {
    await setDoc(doc(db, 'questionBank', cleanId), payload);
    return {
      ...q,
      id: cleanId,
      prompt,
      explanation,
      isModified: !q.isCustom,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteOrResetQuestionOverride(questionId: string): Promise<void> {
  const path = `questionBank/${questionId}`;
  try {
    await deleteDoc(doc(db, 'questionBank', questionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function buildDefaultDiagramForSection(section: ScienceSection, caption: string): QuizDiagramSpec {
  if (section === 'biology') {
    return {
      type: 'image',
      imageUrl: '/src/assets/images/diagram_bio_cells_1795764504052.jpg',
      caption: caption || 'Cambridge 5129 Biology Reference Diagram',
    };
  }
  if (section === 'chemistry') {
    return {
      type: 'svg_bonding',
      caption: caption || 'Cambridge 5129 Chemistry Reference Diagram',
      svgData: { title: 'Chemical Concept', subtitle: 'Cambridge 5129 Syllabus' },
    };
  }
  return {
    type: 'svg_wave',
    caption: caption || 'Cambridge 5129 Physics Reference Diagram',
    svgData: { title: 'Physics Concept', subtitle: 'Cambridge 5129 Syllabus' },
  };
}

export type QuestionLookup = Map<string, QuizQuestion>;
