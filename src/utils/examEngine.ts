import {
  BroadSubject,
  ExamAttempt,
  ExamAttemptSubjectStats,
  ExamQuestionItem,
  ExamSimMode,
} from '../types/neet';
import { getBroadSubject, toLocalDateStr } from './calculations';

export type QuestionPaletteState =
  | 'unanswered'
  | 'answered'
  | 'marked'
  | 'answered_marked';

export function getQuestionPaletteState(
  selectedOption: number | undefined,
  markedForReview: boolean
): QuestionPaletteState {
  const hasAnswer = selectedOption !== undefined && selectedOption >= 0;
  if (hasAnswer && markedForReview) return 'answered_marked';
  if (hasAnswer) return 'answered';
  if (markedForReview) return 'marked';
  return 'unanswered';
}

export function selectExamQuestions(params: {
  pool: ExamQuestionItem[];
  mode: ExamSimMode;
  subjectFilter?: BroadSubject | 'All';
}): ExamQuestionItem[] {
  const { pool, mode, subjectFilter = 'All' } = params;
  if (mode === 'subject45' && subjectFilter !== 'All') {
    return pool.filter((q) => getBroadSubject(q.subject) === subjectFilter);
  }
  if (mode === 'quick15') {
    // Balanced sample of 12 questions (3 Physics, 3 Chem, 3 Botany, 3 Zoology)
    const p = pool.filter((q) => q.subject === 'Physics').slice(0, 3);
    const c = pool.filter((q) => q.subject === 'Chemistry').slice(0, 3);
    const b = pool.filter((q) => q.subject === 'Botany').slice(0, 3);
    const z = pool.filter((q) => q.subject === 'Zoology').slice(0, 3);
    return [...p, ...c, ...b, ...z];
  }
  return pool.slice();
}

export function scoreExamSubmission(params: {
  title: string;
  mode: ExamSimMode;
  questions: ExamQuestionItem[];
  answers: Record<string, number>;
  timeTakenSeconds: number;
  date?: string;
}): ExamAttempt {
  const { title, mode, questions, answers, timeTakenSeconds, date = toLocalDateStr() } = params;

  const subjectBreakdown: Record<BroadSubject, ExamAttemptSubjectStats> = {
    Physics: { correct: 0, incorrect: 0, unattempted: 0, score: 0, maxMarks: 0 },
    Chemistry: { correct: 0, incorrect: 0, unattempted: 0, score: 0, maxMarks: 0 },
    Biology: { correct: 0, incorrect: 0, unattempted: 0, score: 0, maxMarks: 0 },
  };

  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  for (const q of questions) {
    const broad = getBroadSubject(q.subject);
    const bucket = subjectBreakdown[broad];
    bucket.maxMarks += 4;

    const picked = answers[q.id];
    if (picked === undefined || picked < 0) {
      unattemptedCount += 1;
      bucket.unattempted += 1;
    } else if (picked === q.correctIndex) {
      correctCount += 1;
      bucket.correct += 1;
      bucket.score += 4;
    } else {
      incorrectCount += 1;
      bucket.incorrect += 1;
      bucket.score -= 1;
    }
  }

  const score = correctCount * 4 - incorrectCount;
  const maxMarks = questions.length * 4;
  const attempted = correctCount + incorrectCount;
  const accuracyPct = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
  const safeSeconds = Math.max(1, Math.round(timeTakenSeconds));
  const avgSecondsPerQuestion =
    questions.length > 0 ? Math.round(safeSeconds / questions.length) : 0;

  return {
    id: `exam_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    date,
    mode,
    totalQuestions: questions.length,
    correctCount,
    incorrectCount,
    unattemptedCount,
    score,
    maxMarks,
    accuracyPct,
    timeTakenSeconds: safeSeconds,
    avgSecondsPerQuestion,
    subjectBreakdown,
  };
}
