import { BIOLOGY_QUESTIONS } from './quizBiology.ts';
import { CHEMISTRY_QUESTIONS } from './quizChemistry.ts';
import { PHYSICS_QUESTIONS } from './quizPhysics.ts';
import type { QuizQuestion, ScienceSection } from '../types.ts';

export const ALL_QUIZ_QUESTIONS: QuizQuestion[] = [
  ...BIOLOGY_QUESTIONS,
  ...CHEMISTRY_QUESTIONS,
  ...PHYSICS_QUESTIONS,
];

export const QUESTION_BY_ID: Map<string, QuizQuestion> = new Map(
  ALL_QUIZ_QUESTIONS.map((q) => [q.id, q]),
);

export function getQuestionsBySection(section: ScienceSection): QuizQuestion[] {
  if (section === 'biology') return BIOLOGY_QUESTIONS;
  if (section === 'chemistry') return CHEMISTRY_QUESTIONS;
  return PHYSICS_QUESTIONS;
}
