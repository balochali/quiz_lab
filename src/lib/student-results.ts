import { db } from "./db";
import { answerScore } from "./grading";
import { quizLinkClosed } from "./quiz-schedule";
import { finalMarks } from "./score-adjustments";

type Release = { showResults: boolean; resultsReleasedAt: Date | null };
const released = (attempt: { status: string; gradingPending: boolean; quiz: Release }) =>
  attempt.status !== "IN_PROGRESS" && !attempt.gradingPending && (attempt.quiz.showResults || !!attempt.quiz.resultsReleasedAt);

export async function studentAttempts(accountId: string) {
  const attempts = await db.quizAttempt.findMany({
    where: { student: { accountId } }, orderBy: { startedAt: "desc" },
    select: { id: true, quizTitle: true, status: true, startedAt: true, submittedAt: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true, gradingPending: true,
      quiz: { select: { course: true, showResults: true, resultsReleasedAt: true } } },
  });
  // Unreleased marks never leave this function.
  return attempts.map(attempt => ({
    id: attempt.id, title: attempt.quizTitle, course: attempt.quiz.course, status: attempt.status, date: attempt.submittedAt ?? attempt.startedAt,
    gradingPending: attempt.gradingPending, total: attempt.totalMarks, score: released(attempt) ? finalMarks(attempt) : null,
  }));
}

export async function studentAttempt(accountId: string, id: string) {
  const attempt = await db.quizAttempt.findFirst({
    where: { id, student: { accountId }, status: { not: "IN_PROGRESS" } },
    include: { answers: { include: { option: true } }, quiz: { select: { course: true, showResults: true, resultsReleasedAt: true, closedAt: true, expiresAt: true, questions: { orderBy: { position: "asc" } } } } },
  });
  if (!attempt) return null;
  const visible = released(attempt);
  // While the link accepts attempts, answers stay hidden so they cannot be passed to classmates.
  const reviewable = visible && quizLinkClosed(attempt.quiz);
  const answers = new Map(attempt.answers.map(answer => [answer.questionId, answer]));
  return {
    title: attempt.quizTitle, course: attempt.quiz.course, status: attempt.status, submittedAt: attempt.submittedAt, gradingPending: attempt.gradingPending,
    total: attempt.totalMarks, score: visible ? finalMarks(attempt) : null, adjusted: visible && attempt.adjustedMarks !== null,
    questions: !reviewable ? null : attempt.quiz.questions.map(question => {
      const answer = answers.get(question.id);
      const text = answer?.option?.text ?? answer?.textAnswer?.trim();
      const score = answer ? answerScore({ ...answer, question }) : 0;
      return { id: question.id, text: question.text, marks: question.marks, answer: text || null, score,
        state: !text ? "unanswered" as const : score === question.marks ? "correct" as const : score > 0 ? "partial" as const : "incorrect" as const };
    }),
  };
}
