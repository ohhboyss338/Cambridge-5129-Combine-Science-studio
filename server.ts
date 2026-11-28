import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import { getQuestionsBySection, QUESTION_BY_ID } from './src/data/quizBank.ts';
import { SYLLABUS_TOPICS } from './src/data/syllabus.ts';
import type {
  ClientQuizQuestion,
  GradedQuestionResult,
  QuestionFormat,
  QuizQuestion,
  RankingEntry,
  ScienceSection,
  StudentAnswerValue,
  StudentProfile,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'db.json');
if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database path');
}

const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredStudent extends StudentProfile {
  passcodeHash?: string;
  seenQuestionIds: string[];
}

interface StoredAttempt {
  id: string;
  studentId: string;
  section: ScienceSection;
  topicId: string; // 'all' or specific topic id
  format: QuestionFormat | 'mixed';
  score: number;
  total: number;
  percentage: number;
  elapsedSeconds: number;
  createdAt: string;
}

interface DatabaseSchema {
  students: StoredStudent[];
  attempts: StoredAttempt[];
}

function ensureDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed: DatabaseSchema = {
      students: [],
      attempts: [],
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    return {
      students: Array.isArray(parsed.students) ? parsed.students : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    };
  } catch {
    return { students: [], attempts: [] };
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPasscode(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 32);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(studentId: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: studentId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: string };
    return typeof parsed.sub === 'string' ? parsed.sub : null;
  } catch {
    return null;
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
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
    const correctMap: Record<string, string> = {};
    let matches = 0;
    const studentLines: string[] = [];
    const correctLines: string[] = [];
    for (const pair of pairs) {
      correctMap[pair.left] = pair.right;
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

function getAuthenticatedStudent(req: express.Request, db: DatabaseSchema): StoredStudent | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const studentId = verifyToken(token);
  if (!studentId) return null;
  return db.students.find((s) => s.id === studentId) || null;
}

const VALID_SECTIONS = new Set<ScienceSection>(['biology', 'chemistry', 'physics']);
const VALID_FORMATS = new Set<string>(['mixed', 'mcq', 'fill', 'matching', 'labelling']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/auth/signup', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const className = typeof req.body?.className === 'string' ? req.body.className.trim() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (name.length < 2 || name.length > 60) {
      res.status(400).json({ error: 'Student name must be between 2 and 60 characters.' });
      return;
    }
    if (className.length < 1 || className.length > 30) {
      res.status(400).json({ error: 'Please enter your class (e.g., 4 Science A).' });
      return;
    }

    const db = ensureDb();
    const existing = db.students.find(
      (s) => s.name.toLowerCase() === name.toLowerCase() && s.className.toLowerCase() === className.toLowerCase(),
    );
    if (existing) {
      res.status(409).json({ error: 'This student name and class is already registered. Please use Log In.' });
      return;
    }

    const student: StoredStudent = {
      id: crypto.randomUUID(),
      name,
      className,
      role: 'student',
      createdAt: new Date().toISOString(),
      passcodeHash: passcode.length > 0 ? hashPasscode(passcode) : undefined,
      seenQuestionIds: [],
    };

    db.students.push(student);
    saveDb(db);

    const token = signToken(student.id);
    res.json({
      token,
      student: {
        id: student.id,
        name: student.name,
        className: student.className,
        role: student.role || 'student',
        createdAt: student.createdAt,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const className = typeof req.body?.className === 'string' ? req.body.className.trim() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!name || !className) {
      res.status(400).json({ error: 'Please enter both Student Name and Class.' });
      return;
    }

    const db = ensureDb();
    const student = db.students.find(
      (s) => s.name.toLowerCase() === name.toLowerCase() && s.className.toLowerCase() === className.toLowerCase(),
    );

    if (!student) {
      res.status(404).json({ error: 'No account found for that Student Name and Class. Please Sign Up first.' });
      return;
    }

    if (student.passcodeHash) {
      if (!passcode || !verifyPasscode(passcode, student.passcodeHash)) {
        res.status(401).json({ error: 'Incorrect passcode for this student profile.' });
        return;
      }
    }

    const token = signToken(student.id);
    res.json({
      token,
      student: {
        id: student.id,
        name: student.name,
        className: student.className,
        role: student.role || 'student',
        createdAt: student.createdAt,
      },
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const db = ensureDb();
    const student = getAuthenticatedStudent(req, db);
    if (!student) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({
      student: {
        id: student.id,
        name: student.name,
        className: student.className,
        role: student.role || 'student',
        createdAt: student.createdAt,
      },
    });
  });

  app.get('/api/quiz/start', (req, res) => {
    const db = ensureDb();
    const student = getAuthenticatedStudent(req, db);
    if (!student) {
      res.status(401).json({ error: 'Please log in to start a quiz.' });
      return;
    }

    const section = String(req.query.section || '') as ScienceSection;
    const topicId = String(req.query.topicId || 'all');
    const format = String(req.query.format || 'mixed');

    if (!VALID_SECTIONS.has(section)) {
      res.status(400).json({ error: 'Invalid science section. Choose biology, chemistry, or physics.' });
      return;
    }
    if (!VALID_FORMATS.has(format)) {
      res.status(400).json({ error: 'Invalid question format.' });
      return;
    }

    // Strict section isolation: never mix Biology, Chemistry, and Physics
    const sectionPool = getQuestionsBySection(section);
    let pool = topicId === 'all' ? sectionPool : sectionPool.filter((q) => q.topicId === topicId);

    if (format !== 'mixed') {
      const formatMatched = pool.filter((q) => q.format === format);
      if (formatMatched.length >= 15) {
        pool = formatMatched;
      } else if (topicId !== 'all') {
        // If a single topic has fewer than 15 questions of that format, keep those first and top up from the same section + same format (never crossing sections!)
        const sameFormatInSection = sectionPool.filter((q) => q.format === format && q.topicId !== topicId);
        const sameTopicOtherFormats = pool.filter((q) => q.format !== format);
        pool = [...formatMatched, ...shuffleArray(sameTopicOtherFormats), ...shuffleArray(sameFormatInSection)];
      } else {
        pool = formatMatched;
      }
    } else if (topicId !== 'all' && pool.length < 15) {
      // Single topic with mixed formats: include all questions for that topic first, then top up within same section
      const otherInSection = shuffleArray(sectionPool.filter((q) => q.topicId !== topicId));
      pool = [...pool, ...otherInSection];
    }

    const seenSet = new Set(student.seenQuestionIds);
    const unseen = shuffleArray(pool.filter((q) => !seenSet.has(q.id)));
    const seen = shuffleArray(pool.filter((q) => seenSet.has(q.id)));

    const selected: QuizQuestion[] = [];
    const seenIdsInSelection = new Set<string>();

    for (const q of [...unseen, ...seen]) {
      if (selected.length >= 15) break;
      if (!seenIdsInSelection.has(q.id)) {
        seenIdsInSelection.add(q.id);
        selected.push(q);
      }
    }

    res.json({
      section,
      topicId,
      format,
      durationSeconds: 300,
      questions: selected.map(sanitizeQuestion),
    });
  });

  app.post('/api/quiz/retry', (req, res) => {
    const db = ensureDb();
    const student = getAuthenticatedStudent(req, db);
    if (!student) {
      res.status(401).json({ error: 'Please log in to retry questions.' });
      return;
    }

    const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds : [];
    const questions: ClientQuizQuestion[] = [];
    for (const id of questionIds) {
      if (typeof id === 'string') {
        const q = QUESTION_BY_ID.get(id);
        if (q) questions.push(sanitizeQuestion(q));
      }
    }

    if (questions.length === 0) {
      res.status(400).json({ error: 'No valid wrong questions provided for retry.' });
      return;
    }

    res.json({
      questions: shuffleArray(questions),
      durationSeconds: 300,
    });
  });

  app.post('/api/quiz/submit', (req, res) => {
    const db = ensureDb();
    const student = getAuthenticatedStudent(req, db);
    if (!student) {
      res.status(401).json({ error: 'Please log in to submit your quiz.' });
      return;
    }

    const section = String(req.body?.section || '') as ScienceSection;
    const topicId = String(req.body?.topicId || 'all');
    const format = String(req.body?.format || 'mixed') as QuestionFormat | 'mixed';
    const questionIds = Array.isArray(req.body?.questionIds) ? (req.body.questionIds as string[]) : [];
    const answers = (req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {}) as Record<
      string,
      StudentAnswerValue
    >;
    const elapsedSeconds = Math.max(0, Math.min(300, Number(req.body?.elapsedSeconds) || 0));
    const isRetry = Boolean(req.body?.isRetry);

    if (!VALID_SECTIONS.has(section)) {
      res.status(400).json({ error: 'Invalid science section.' });
      return;
    }

    const results: GradedQuestionResult[] = [];
    const wrongQuestionIds: string[] = [];
    let score = 0;

    for (const qId of questionIds) {
      const q = QUESTION_BY_ID.get(qId);
      if (!q || q.section !== section) continue;
      const graded = gradeQuestion(q, answers[qId]);
      results.push(graded);
      if (graded.isCorrect) {
        score++;
      } else {
        wrongQuestionIds.push(q.id);
      }
      if (!student.seenQuestionIds.includes(q.id)) {
        student.seenQuestionIds.push(q.id);
      }
    }

    const total = results.length || 1;
    const percentage = Math.round((score / total) * 100);

    // Keep seen history bounded gracefully if student completes entire pool
    const sectionPoolCount = getQuestionsBySection(section).length;
    const seenInSection = student.seenQuestionIds.filter((id) => QUESTION_BY_ID.get(id)?.section === section);
    if (seenInSection.length >= sectionPoolCount) {
      student.seenQuestionIds = student.seenQuestionIds.filter((id) => QUESTION_BY_ID.get(id)?.section !== section);
    }

    if (!isRetry && results.length > 0) {
      db.attempts.push({
        id: crypto.randomUUID(),
        studentId: student.id,
        section,
        topicId,
        format,
        score,
        total,
        percentage,
        elapsedSeconds,
        createdAt: new Date().toISOString(),
      });
    }

    saveDb(db);

    res.json({
      score,
      total,
      percentage,
      elapsedSeconds,
      isRetry,
      results,
      wrongQuestionIds,
    });
  });

  app.get('/api/rankings', (req, res) => {
    const db = ensureDb();
    const scope = String(req.query.scope || 'overall'); // 'overall' | 'biology' | 'chemistry' | 'physics' | 'topic'
    const topicId = String(req.query.topicId || '');
    const classFilter = String(req.query.classFilter || 'all');

    const classes = Array.from(new Set(db.students.map((s) => s.className))).sort();

    const filteredStudents =
      classFilter === 'all'
        ? db.students
        : db.students.filter((s) => s.className.toLowerCase() === classFilter.toLowerCase());

    const entries: RankingEntry[] = [];

    for (const s of filteredStudents) {
      const studentAttempts = db.attempts.filter((a) => a.studentId === s.id);
      let relevant = studentAttempts;

      if (scope === 'biology' || scope === 'chemistry' || scope === 'physics') {
        relevant = studentAttempts.filter((a) => a.section === scope);
      } else if (scope === 'topic' && topicId) {
        relevant = studentAttempts.filter((a) => a.topicId === topicId);
      }

      if (relevant.length === 0) continue;

      const bestAttempt = relevant.reduce((best, curr) => {
        if (curr.percentage > best.percentage) return curr;
        if (curr.percentage === best.percentage && curr.elapsedSeconds < best.elapsedSeconds) return curr;
        return best;
      }, relevant[0]);

      const avgPct = Math.round(relevant.reduce((acc, a) => acc + a.percentage, 0) / relevant.length);

      const bioAttempts = studentAttempts.filter((a) => a.section === 'biology');
      const chemAttempts = studentAttempts.filter((a) => a.section === 'chemistry');
      const physAttempts = studentAttempts.filter((a) => a.section === 'physics');

      const avgOf = (list: StoredAttempt[]) =>
        list.length > 0 ? Math.round(list.reduce((acc, a) => acc + a.percentage, 0) / list.length) : null;

      entries.push({
        studentId: s.id,
        name: s.name,
        className: s.className,
        bestScore: bestAttempt.score,
        totalQuestions: bestAttempt.total,
        bestPercentage: bestAttempt.percentage,
        averagePercentage: avgPct,
        quizzesCompleted: relevant.length,
        bestTimeSeconds: bestAttempt.elapsedSeconds,
        biologyAvg: avgOf(bioAttempts),
        chemistryAvg: avgOf(chemAttempts),
        physicsAvg: avgOf(physAttempts),
      });
    }

    entries.sort((a, b) => {
      if (b.averagePercentage !== a.averagePercentage) return b.averagePercentage - a.averagePercentage;
      if (b.bestPercentage !== a.bestPercentage) return b.bestPercentage - a.bestPercentage;
      if (b.quizzesCompleted !== a.quizzesCompleted) return b.quizzesCompleted - a.quizzesCompleted;
      return a.bestTimeSeconds - b.bestTimeSeconds;
    });

    res.json({
      scope,
      topicId,
      classes,
      topics: SYLLABUS_TOPICS.map((t) => ({ id: t.id, number: t.number, title: t.title, section: t.section })),
      rankings: entries,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Cambridge 5129 Combined Science Studio listening on port ${port}`);
  });
}

startServer();
