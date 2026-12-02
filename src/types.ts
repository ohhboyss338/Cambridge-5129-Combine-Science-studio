export type ScienceSection = 'biology' | 'chemistry' | 'physics';

export type QuestionFormat = 'mcq' | 'fill' | 'matching' | 'labelling';

export interface MindMapChildNode {
  id: string;
  label: string;
  detail: string;
  keyTerm?: string;
}

export interface MindMapBranch {
  id: string;
  title: string;
  summary: string;
  children: MindMapChildNode[];
}

export interface SyllabusTopic {
  id: string;
  number: number;
  section: ScienceSection;
  title: string;
  subtopics: string[];
  bulletNotes: {
    heading: string;
    points: string[];
  }[];
  keyEquationsOrTests?: string[];
  diagramImage?: string;
  bio3dModelId?: Bio3DModelId;
  mindMap: {
    centralTitle: string;
    branches: MindMapBranch[];
  };
}

export type Bio3DModelId =
  | 'animal_cell'
  | 'plant_cell'
  | 'leaf'
  | 'heart'
  | 'alveoli'
  | 'digestive_system'
  | 'neuron';

export interface Bio3DHotspot {
  id: string;
  label: string;
  syllabusRef: string;
  definition: string;
  functionDetail: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
  color: string;
}

export interface Bio3DModelSpec {
  id: Bio3DModelId;
  title: string;
  topicRef: string;
  subtitle: string;
  overview: string;
  hotspots: Bio3DHotspot[];
}

export interface DiagramPin {
  number: number;
  xPercent: number;
  yPercent: number;
  correctLabel: string;
}

export interface QuizDiagramSpec {
  type: 'image' | 'svg_circuit' | 'svg_wave' | 'svg_motion_graph' | 'svg_ph_scale' | 'svg_chromatography' | 'svg_nuclear' | 'svg_bonding' | 'svg_refraction';
  imageUrl?: string;
  caption: string;
  pins?: DiagramPin[];
  svgData?: Record<string, string | number>;
}

export interface QuizQuestion {
  id: string;
  section: ScienceSection;
  topicId: string;
  topicTitle: string;
  format: QuestionFormat;
  prompt: string;
  diagram: QuizDiagramSpec;
  // MCQ
  options?: string[];
  correctOption?: string;
  // Fill in the blank
  blankSentence?: string;
  acceptedAnswers?: string[];
  // Matching
  matchPairs?: { left: string; right: string }[];
  // Labelling
  labelBank?: string[];
  explanation: string;
}

export interface ClientQuizQuestion {
  id: string;
  section: ScienceSection;
  topicId: string;
  topicTitle: string;
  format: QuestionFormat;
  prompt: string;
  diagram: QuizDiagramSpec;
  options?: string[];
  blankSentence?: string;
  matchLeftItems?: string[];
  matchRightItems?: string[];
  labelBank?: string[];
}

export type StudentAnswerValue =
  | string
  | Record<string, string>;

export interface GradedQuestionResult {
  questionId: string;
  prompt: string;
  format: QuestionFormat;
  topicTitle: string;
  diagram: QuizDiagramSpec;
  isCorrect: boolean;
  studentAnswerDisplay: string;
  correctAnswerDisplay: string;
  explanation: string;
}

export type UserRole = 'student' | 'teacher';

export interface StudentProfile {
  id: string;
  name: string;
  className: string;
  email?: string;
  role: UserRole;
  readTopicIds?: string[];
  createdAt: string;
}

export interface ManagedQuizQuestion extends QuizQuestion {
  disabled?: boolean;
  isCustom?: boolean;
  isModified?: boolean;
}

export interface AppSettings {
  quizDurationSeconds: number;
  questionsPerQuiz: number;
  secondsPer10Questions: number;
  requireNotesBeforeQuiz: boolean;
  biologyEnabled: boolean;
  chemistryEnabled: boolean;
  physicsEnabled: boolean;
  quizzesEnabled: boolean;
  gamesEnabled: boolean;
  studyHubEnabled: boolean;
  bio3dEnabled: boolean;
  allowRetry: boolean;
  showRankings: boolean;
  announcement: string;
  updatedBy?: string;
}

export interface RankingEntry {
  studentId: string;
  name: string;
  className: string;
  bestScore: number;
  totalQuestions: number;
  bestPercentage: number;
  averagePercentage: number;
  quizzesCompleted: number;
  bestTimeSeconds: number;
  avgTimeSeconds?: number;
  biologyAvg?: number | null;
  chemistryAvg?: number | null;
  physicsAvg?: number | null;
}

export interface DirectoryUser {
  uid: string;
  name: string;
  className: string;
  role: UserRole;
  friendCode: string;
  updatedAt: string;
}

export type FriendshipStatus = 'pending' | 'accepted';

export interface Friendship {
  id: string;
  uid1: string;
  uid2: string;
  uid1Name: string;
  uid1Class: string;
  uid2Name: string;
  uid2Class: string;
  requesterId: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatThread {
  id: string;
  uid1: string;
  uid2: string;
  lastMessage: string;
  lastSenderId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  uid1: string;
  uid2: string;
  text: string;
  createdAt: string;
}
