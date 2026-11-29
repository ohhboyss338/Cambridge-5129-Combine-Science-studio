import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type { AppSettings, QuestionFormat, ScienceSection } from '../types.ts';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  quizDurationSeconds: 300,
  questionsPerQuiz: 10,
  secondsPer10Questions: 300,
  requireNotesBeforeQuiz: true,
  biologyEnabled: true,
  chemistryEnabled: true,
  physicsEnabled: true,
  quizzesEnabled: true,
  gamesEnabled: true,
  studyHubEnabled: true,
  bio3dEnabled: true,
  allowRetry: true,
  showRankings: true,
  announcement: '',
};

export function computeQuizDurationSeconds(questionCount: number, secondsPer10Questions: number): number {
  const clampedCount = Math.max(10, Math.min(55, Math.round(questionCount || 10)));
  const clampedRate = Math.max(60, Math.min(1200, Math.round(secondsPer10Questions || 300)));
  return Math.max(60, Math.min(7200, Math.round((clampedCount / 10) * clampedRate)));
}

export interface AdminStudentRecord {
  id: string;
  name: string;
  className: string;
  email: string;
  seenCount: number;
}

export interface AdminAttemptRecord {
  id: string;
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
  createdAtIso: string;
}

export async function fetchAppSettings(): Promise<AppSettings> {
  const path = 'appSettings/global';
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'global'));
    if (!snap.exists()) {
      return DEFAULT_APP_SETTINGS;
    }
    const d = snap.data();
    const questionsPerQuiz = Math.max(10, Math.min(55, Number(d.questionsPerQuiz || 10)));
    const secondsPer10Questions = Math.max(
      60,
      Math.min(1200, Number(d.secondsPer10Questions || d.quizDurationSeconds || 300)),
    );
    return {
      quizDurationSeconds: computeQuizDurationSeconds(questionsPerQuiz, secondsPer10Questions),
      questionsPerQuiz,
      secondsPer10Questions,
      requireNotesBeforeQuiz: d.requireNotesBeforeQuiz !== false,
      biologyEnabled: d.biologyEnabled !== false,
      chemistryEnabled: d.chemistryEnabled !== false,
      physicsEnabled: d.physicsEnabled !== false,
      quizzesEnabled: d.quizzesEnabled !== false,
      gamesEnabled: d.gamesEnabled !== false,
      studyHubEnabled: d.studyHubEnabled !== false,
      bio3dEnabled: d.bio3dEnabled !== false,
      allowRetry: d.allowRetry !== false,
      showRankings: d.showRankings !== false,
      announcement: typeof d.announcement === 'string' ? d.announcement : '',
      updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveAppSettings(adminUid: string, settings: AppSettings): Promise<AppSettings> {
  const path = 'appSettings/global';
  const questionsPerQuiz = Math.max(10, Math.min(55, Math.round(settings.questionsPerQuiz)));
  const secondsPer10Questions = Math.max(60, Math.min(1200, Math.round(settings.secondsPer10Questions || 300)));
  const quizDurationSeconds = computeQuizDurationSeconds(questionsPerQuiz, secondsPer10Questions);
  const payload = {
    quizDurationSeconds,
    questionsPerQuiz,
    secondsPer10Questions,
    requireNotesBeforeQuiz: Boolean(settings.requireNotesBeforeQuiz),
    biologyEnabled: Boolean(settings.biologyEnabled),
    chemistryEnabled: Boolean(settings.chemistryEnabled),
    physicsEnabled: Boolean(settings.physicsEnabled),
    quizzesEnabled: Boolean(settings.quizzesEnabled),
    gamesEnabled: Boolean(settings.gamesEnabled),
    studyHubEnabled: Boolean(settings.studyHubEnabled),
    bio3dEnabled: Boolean(settings.bio3dEnabled),
    allowRetry: Boolean(settings.allowRetry),
    showRankings: Boolean(settings.showRankings),
    announcement: settings.announcement.trim().slice(0, 280),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'appSettings', 'global'), payload);
    return {
      ...payload,
      updatedBy: adminUid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchAllStudentsForAdmin(): Promise<AdminStudentRecord[]> {
  const path = 'students';
  try {
    const snap = await getDocs(query(collection(db, path), where('className', '>=', '')));
    const list: AdminStudentRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      list.push({
        id: docSnap.id,
        name: String(d.name || 'Student'),
        className: String(d.className || 'General'),
        email: String(d.email || ''),
        seenCount: Array.isArray(d.seenQuestionIds) ? d.seenQuestionIds.length : 0,
      });
    });
    return list.sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateStudentByAdmin(
  studentId: string,
  updates: { name: string; className: string },
): Promise<void> {
  const path = `students/${studentId}`;
  const name = updates.name.trim().slice(0, 60);
  const className = updates.className.trim().slice(0, 30);
  if (name.length < 2 || className.length < 1) {
    throw new Error('Student name (min 2 chars) and class are required.');
  }
  try {
    await updateDoc(doc(db, 'students', studentId), {
      name,
      className,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function resetStudentSeenQuestions(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      seenQuestionIds: [],
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStudentByAdmin(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchAllAttemptsForAdmin(): Promise<AdminAttemptRecord[]> {
  const path = 'attempts';
  try {
    const snap = await getDocs(query(collection(db, path), where('total', '>=', 1)));
    const list: AdminAttemptRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const createdAtIso =
        d.createdAt && typeof d.createdAt.toDate === 'function'
          ? d.createdAt.toDate().toISOString()
          : '';
      list.push({
        id: docSnap.id,
        studentId: String(d.studentId || ''),
        studentName: String(d.studentName || 'Student'),
        className: String(d.className || ''),
        section: d.section as ScienceSection,
        topicId: String(d.topicId || 'all'),
        format: (d.format || 'mixed') as QuestionFormat | 'mixed',
        score: Number(d.score || 0),
        total: Number(d.total || 15),
        percentage: Number(d.percentage || 0),
        elapsedSeconds: Number(d.elapsedSeconds || 0),
        createdAtIso,
      });
    });
    return list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteAttemptByAdmin(attemptId: string): Promise<void> {
  const path = `attempts/${attemptId}`;
  try {
    await deleteDoc(doc(db, 'attempts', attemptId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearStudentAttemptsByAdmin(attemptIds: string[]): Promise<void> {
  for (const id of attemptIds) {
    await deleteAttemptByAdmin(id);
  }
}
