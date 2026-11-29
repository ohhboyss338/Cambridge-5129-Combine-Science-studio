import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getQuestionsBySection, QUESTION_BY_ID } from '../data/quizBank.ts';
import { SYLLABUS_TOPICS } from '../data/syllabus.ts';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import { getMergedQuestionBank } from './questionAdminService.ts';
import type {
  ClientQuizQuestion,
  GradedQuestionResult,
  QuestionFormat,
  QuizQuestion,
  RankingEntry,
  ScienceSection,
  StudentAnswerValue,
  StudentProfile,
} from '../types.ts';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sanitizeQuestion(q: QuizQuestion): ClientQuizQuestion {
  const base: ClientQuizQuestion = {
    id: q.id,
    section: q.section,
    topicId: q.topicId,
    topicTitle: q.topicTitle,
    format: q.format,
    prompt: q.prompt,
    diagram: q.diagram,
  };
  if (q.format === 'mcq' && q.options) {
    base.options = shuffleArray(q.options);
  } else if (q.format === 'fill' && q.blankSentence) {
    base.blankSentence = q.blankSentence;
  } else if (q.format === 'matching' && q.matchPairs) {
    base.matchLeftItems = q.matchPairs.map((p) => p.left);
    base.matchRightItems = shuffleArray(q.matchPairs.map((p) => p.right));
  } else if (q.format === 'labelling' && q.labelBank) {
    base.labelBank = shuffleArray(q.labelBank);
  }
  return base;
}

function normalizeBlank(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function gradeQuestion(q: QuizQuestion, rawAns: StudentAnswerValue | undefined): GradedQuestionResult {
  let isCorrect = false;
  let studentAnswerDisplay = 'No answer';
  let correctAnswerDisplay = '';

  if (q.format === 'mcq') {
    const ans = typeof rawAns === 'string' ? rawAns : '';
    studentAnswerDisplay = ans || 'No answer';
    correctAnswerDisplay = q.correctOption || '';
    isCorrect = ans === q.correctOption;
  } else if (q.format === 'fill') {
    const ans = typeof rawAns === 'string' ? rawAns : '';
    studentAnswerDisplay = ans.trim() || 'No answer';
    const accepted = (q.acceptedAnswers || []).map(normalizeBlank);
    correctAnswerDisplay = q.acceptedAnswers?.[0] || '';
    isCorrect = accepted.includes(normalizeBlank(ans));
  } else if (q.format === 'matching') {
    const mapAns = rawAns && typeof rawAns === 'object' ? rawAns : {};
    const pairs = q.matchPairs || [];
    let matches = 0;
    const studentLines: string[] = [];
    const correctLines: string[] = [];
    for (const pair of pairs) {
      const chosen = mapAns[pair.left] || '—';
      if (chosen === pair.right) matches++;
      studentLines.push(`${pair.left} → ${chosen}`);
      correctLines.push(`${pair.left} → ${pair.right}`);
    }
    isCorrect = pairs.length > 0 && matches === pairs.length;
    studentAnswerDisplay = studentLines.join(' | ');
    correctAnswerDisplay = correctLines.join(' | ');
  } else if (q.format === 'labelling') {
    const mapAns = rawAns && typeof rawAns === 'object' ? rawAns : {};
    const pins = q.diagram.pins || [];
    let matches = 0;
    const studentLines: string[] = [];
    const correctLines: string[] = [];
    for (const pin of pins) {
      const key = String(pin.number);
      const chosen = mapAns[key] || '—';
      if (chosen === pin.correctLabel) matches++;
      studentLines.push(`#${pin.number}: ${chosen}`);
      correctLines.push(`#${pin.number}: ${pin.correctLabel}`);
    }
    isCorrect = pins.length > 0 && matches === pins.length;
    studentAnswerDisplay = studentLines.join(' | ');
    correctAnswerDisplay = correctLines.join(' | ');
  }

  return {
    questionId: q.id,
    prompt: q.prompt,
    format: q.format,
    topicTitle: q.topicTitle,
    diagram: q.diagram,
    isCorrect,
    studentAnswerDisplay,
    correctAnswerDisplay,
    explanation: q.explanation,
  };
}

function hashStudentCohort(studentId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < studentId.length; i++) {
    hash ^= studentId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Rotates an array by a student-unique cohort offset and shuffles each cohort slice
 * so different students starting simultaneously receive non-overlapping question sets.
 */
function selectDisjointForStudent(
  items: QuizQuestion[],
  studentId: string,
  needed: number,
): QuizQuestion[] {
  if (items.length <= needed) return shuffleArray(items);
  const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
  const cohortStep = Math.max(1, Math.floor(sorted.length / Math.max(2, Math.floor(sorted.length / needed))));
  const offset = (hashStudentCohort(studentId) * Math.min(needed, cohortStep)) % sorted.length;
  const rotated = [...sorted.slice(offset), ...sorted.slice(0, offset)];
  const primaryWindow = shuffleArray(rotated.slice(0, needed));
  const remainder = shuffleArray(rotated.slice(needed));
  return [...primaryWindow, ...remainder];
}

export async function startQuizSession(params: {
  studentId: string;
  section: ScienceSection;
  topicId: string;
  format: QuestionFormat | 'mixed';
  questionCount?: number;
  durationSeconds?: number;
}): Promise<{ durationSeconds: number; questions: ClientQuizQuestion[] }> {
  const { studentId, section, topicId, format } = params;
  const targetCount = Math.max(10, Math.min(55, Math.round(params.questionCount || 10)));
  const targetDuration = Math.max(60, Math.min(7200, Math.round(params.durationSeconds || 300)));
  let seenIds: string[] = [];
  try {
    const snap = await getDoc(doc(db, 'students', studentId));
    if (snap.exists()) {
      const rawSeen = snap.data().seenQuestionIds;
      if (Array.isArray(rawSeen)) {
        seenIds = rawSeen.filter((v): v is string => typeof v === 'string');
      }
    }
  } catch {
    // Teacher Admins do not have a /students doc; default to empty seenIds cleanly
    seenIds = [];
  }

  // Strict single-section isolation: Biology, Chemistry, and Physics never mix
  const mergedAll = await getMergedQuestionBank();
  const sectionPool = mergedAll.filter((q) => q.section === section);
  const topicPool = topicId === 'all' ? sectionPool : sectionPool.filter((q) => q.topicId === topicId);

  let orderedPool: QuizQuestion[] = [];
  if (format !== 'mixed') {
    const topicFormatMatched = topicPool.filter((q) => q.format === format);
    const sectionFormatMatched = sectionPool.filter((q) => q.format === format && q.topicId !== topicId);
    const topicOtherFormats = topicPool.filter((q) => q.format !== format);
    const sectionOtherFormats = sectionPool.filter((q) => q.format !== format && q.topicId !== topicId);
    orderedPool = [
      ...topicFormatMatched,
      ...(topicId !== 'all' ? sectionFormatMatched : []),
      ...topicOtherFormats,
      ...(topicId !== 'all' ? sectionOtherFormats : []),
    ];
  } else {
    const otherInSection = topicId === 'all' ? [] : sectionPool.filter((q) => q.topicId !== topicId);
    orderedPool = [...topicPool, ...otherInSection];
  }

  // Deduplicate keeping priority order
  const uniquePool: QuizQuestion[] = [];
  const seenPoolIds = new Set<string>();
  for (const q of orderedPool) {
    if (!seenPoolIds.has(q.id)) {
      seenPoolIds.add(q.id);
      uniquePool.push(q);
    }
  }

  const seenSet = new Set(seenIds);
  const unseenRaw = uniquePool.filter((q) => !seenSet.has(q.id));
  const seenRaw = uniquePool.filter((q) => seenSet.has(q.id));

  // If choosing a specific format (like MCQ or Fill), prioritise format matches first,
  // then supplement cleanly up to targetCount while keeping student-unique non-overlapping picks
  const primaryPool = format !== 'mixed'
    ? unseenRaw.filter((q) => q.format === format)
    : unseenRaw;
  const fallbackPool = format !== 'mixed'
    ? unseenRaw.filter((q) => q.format !== format)
    : [];

  const prioritizedUnseen = [
    ...selectDisjointForStudent(primaryPool, studentId, targetCount),
    ...selectDisjointForStudent(fallbackPool, studentId, Math.max(0, targetCount - primaryPool.length)),
  ];
  const prioritizedSeen = selectDisjointForStudent(seenRaw, studentId, targetCount);

  const selected: QuizQuestion[] = [];
  const selectedIds = new Set<string>();
  for (const q of [...prioritizedUnseen, ...prioritizedSeen]) {
    if (selected.length >= targetCount) break;
    if (!selectedIds.has(q.id)) {
      selectedIds.add(q.id);
      selected.push(q);
    }
  }

  return {
    durationSeconds: targetDuration,
    questions: shuffleArray(selected).map(sanitizeQuestion),
  };
}

export async function buildRetryQuiz(questionIds: string[], durationSeconds = 300): Promise<{
  durationSeconds: number;
  questions: ClientQuizQuestion[];
}> {
  const merged = await getMergedQuestionBank({ includeDisabled: true });
  const lookup = new Map(merged.map((q) => [q.id, q]));
  const questions: ClientQuizQuestion[] = [];
  for (const id of questionIds) {
    const q = lookup.get(id) || QUESTION_BY_ID.get(id);
    if (q) questions.push(sanitizeQuestion(q));
  }
  return {
    durationSeconds: Math.max(60, Math.min(7200, Math.round(durationSeconds))),
    questions: shuffleArray(questions),
  };
}

export async function submitQuizSession(params: {
  student: StudentProfile;
  section: ScienceSection;
  topicId: string;
  format: QuestionFormat | 'mixed';
  questionIds: string[];
  answers: Record<string, StudentAnswerValue>;
  elapsedSeconds: number;
  isRetry: boolean;
}): Promise<{
  score: number;
  total: number;
  percentage: number;
  elapsedSeconds: number;
  isRetry: boolean;
  results: GradedQuestionResult[];
  wrongQuestionIds: string[];
}> {
  const { student, section, topicId, format, questionIds, answers, isRetry } = params;
  const elapsedSeconds = Math.max(0, Math.min(7200, Math.round(params.elapsedSeconds || 0)));

  const merged = await getMergedQuestionBank({ includeDisabled: true });
  const lookup = new Map(merged.map((q) => [q.id, q]));

  const results: GradedQuestionResult[] = [];
  const wrongQuestionIds: string[] = [];
  const newlySeen: string[] = [];
  let score = 0;

  for (const qId of questionIds) {
    const q = lookup.get(qId) || QUESTION_BY_ID.get(qId);
    if (!q || q.section !== section) continue;
    const graded = gradeQuestion(q, answers[qId]);
    results.push(graded);
    newlySeen.push(q.id);
    if (graded.isCorrect) {
      score++;
    } else {
      wrongQuestionIds.push(q.id);
    }
  }

  const total = Math.max(1, Math.min(55, results.length));
  const clampedScore = Math.max(0, Math.min(total, score));
  const percentage = Math.round((clampedScore / total) * 100);

  if (!isRetry && results.length > 0) {
    const attemptRef = doc(collection(db, 'attempts'));
    const attemptPath = `attempts/${attemptRef.id}`;
    try {
      await setDoc(attemptRef, {
        studentId: student.id,
        studentName: student.name.slice(0, 60),
        className: student.className.slice(0, 30),
        section,
        topicId: topicId.slice(0, 32),
        format,
        score: clampedScore,
        total,
        percentage,
        elapsedSeconds,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, attemptPath);
    }
  }

  // Update bounded seenQuestionIds on student profile (for student accounts)
  if (student.role === 'student') {
    const studentPath = `students/${student.id}`;
    try {
      const studentRef = doc(db, 'students', student.id);
      const snap = await getDoc(studentRef);
      if (snap.exists()) {
        const existingSeen: string[] = Array.isArray(snap.data().seenQuestionIds)
          ? snap.data().seenQuestionIds.filter((v: unknown): v is string => typeof v === 'string')
          : [];

        let merged = Array.from(new Set([...existingSeen, ...newlySeen]));
        const sectionPoolCount = getQuestionsBySection(section).length;
        const seenInSection = merged.filter((id) => QUESTION_BY_ID.get(id)?.section === section);
        if (seenInSection.length >= sectionPoolCount) {
          merged = merged.filter((id) => QUESTION_BY_ID.get(id)?.section !== section);
        }
        if (merged.length > 300) {
          merged = merged.slice(merged.length - 300);
        }

        await updateDoc(studentRef, {
          seenQuestionIds: merged,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, studentPath);
    }
  }

  return {
    score: clampedScore,
    total,
    percentage,
    elapsedSeconds,
    isRetry,
    results,
    wrongQuestionIds,
  };
}

interface FirestoreAttemptRecord {
  studentId: string;
  studentName: string;
  className: string;
  section: ScienceSection;
  topicId: string;
  format: QuestionFormat | 'mixed';
  score: number;
  total: number;
  percentage: number;
  elapsedSeconds: number;
}

export async function fetchRankingsFromFirestore(params: {
  scope: 'overall' | ScienceSection | 'topic';
  topicId?: string;
  classFilter: string;
}): Promise<{
  classes: string[];
  topics: { id: string; number: number; title: string; section: ScienceSection }[];
  rankings: RankingEntry[];
}> {
  const attemptsPath = 'attempts';
  const allAttempts: FirestoreAttemptRecord[] = [];
  try {
    const snap = await getDocs(query(collection(db, attemptsPath), where('total', '>=', 1)));
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (
        typeof d.studentId === 'string' &&
        typeof d.studentName === 'string' &&
        typeof d.className === 'string'
      ) {
        allAttempts.push({
          studentId: d.studentId,
          studentName: d.studentName,
          className: d.className,
          section: d.section as ScienceSection,
          topicId: String(d.topicId || 'all'),
          format: (d.format || 'mixed') as QuestionFormat | 'mixed',
          score: Number(d.score || 0),
          total: Number(d.total || 15),
          percentage: Number(d.percentage || 0),
          elapsedSeconds: Number(d.elapsedSeconds || 0),
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, attemptsPath);
  }

  const classes = Array.from(new Set(allAttempts.map((a) => a.className))).sort();

  const byStudent = new Map<string, FirestoreAttemptRecord[]>();
  for (const attempt of allAttempts) {
    if (
      params.classFilter !== 'all' &&
      attempt.className.toLowerCase() !== params.classFilter.toLowerCase()
    ) {
      continue;
    }
    const list = byStudent.get(attempt.studentId) || [];
    list.push(attempt);
    byStudent.set(attempt.studentId, list);
  }

  const entries: RankingEntry[] = [];
  for (const [studentId, studentAttempts] of byStudent.entries()) {
    let relevant = studentAttempts;
    if (params.scope === 'biology' || params.scope === 'chemistry' || params.scope === 'physics') {
      relevant = studentAttempts.filter((a) => a.section === params.scope);
    } else if (params.scope === 'topic' && params.topicId) {
      relevant = studentAttempts.filter((a) => a.topicId === params.topicId);
    }

    if (relevant.length === 0) continue;

    const latest = studentAttempts[studentAttempts.length - 1];
    const bestAttempt = relevant.reduce((best, curr) => {
      if (curr.percentage > best.percentage) return curr;
      if (curr.percentage === best.percentage && curr.elapsedSeconds < best.elapsedSeconds) return curr;
      return best;
    }, relevant[0]);

    const avgPct = Math.round(relevant.reduce((acc, a) => acc + a.percentage, 0) / relevant.length);
    const avgTimeSeconds = Math.round(relevant.reduce((acc, a) => acc + a.elapsedSeconds, 0) / relevant.length);
    const avgOf = (list: FirestoreAttemptRecord[]) =>
      list.length > 0 ? Math.round(list.reduce((acc, a) => acc + a.percentage, 0) / list.length) : null;

    entries.push({
      studentId,
      name: latest.studentName,
      className: latest.className,
      bestScore: bestAttempt.score,
      totalQuestions: bestAttempt.total,
      bestPercentage: bestAttempt.percentage,
      averagePercentage: avgPct,
      quizzesCompleted: relevant.length,
      bestTimeSeconds: bestAttempt.elapsedSeconds,
      avgTimeSeconds,
      biologyAvg: avgOf(studentAttempts.filter((a) => a.section === 'biology')),
      chemistryAvg: avgOf(studentAttempts.filter((a) => a.section === 'chemistry')),
      physicsAvg: avgOf(studentAttempts.filter((a) => a.section === 'physics')),
    });
  }

  entries.sort((a, b) => {
    if (b.averagePercentage !== a.averagePercentage) return b.averagePercentage - a.averagePercentage;
    if (b.bestPercentage !== a.bestPercentage) return b.bestPercentage - a.bestPercentage;
    if (b.quizzesCompleted !== a.quizzesCompleted) return b.quizzesCompleted - a.quizzesCompleted;
    return a.bestTimeSeconds - b.bestTimeSeconds;
  });

  return {
    classes,
    topics: SYLLABUS_TOPICS.map((t) => ({
      id: t.id,
      number: t.number,
      title: t.title,
      section: t.section,
    })),
    rankings: entries,
  };
}
