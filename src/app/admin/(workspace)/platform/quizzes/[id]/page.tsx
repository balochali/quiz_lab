import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { percentOf, quizState, scoreOf } from "@/lib/platform-overview";
import { averageScore } from "@/lib/score-adjustments";
import { questionTypes } from "@/lib/quiz-schema";
import { count, semesterLabel } from "@/lib/student-directory";
import { CodeContent } from "@/components/code-content";
import { QuizState } from "@/components/admin-parts";
export default async function ReviewQuiz({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const quiz = await db.quiz.findUnique({ where: { id: (await params).id }, include: {
    admin: { select: { email: true } },
    questions: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } },
    attempts: { select: { obtainedMarks: true, adjustedMarks: true, totalMarks: true, submittedAt: true, gradingPending: true } },
  } });
  if (!quiz) notFound();
  const percents = quiz.attempts.map(percentOf).filter(value => value !== null);
  const average = averageScore(quiz.attempts.map(scoreOf));
  return <><header className="admin-page-heading"><Link href="/admin/platform/quizzes">← All quizzes</Link><h1>{quiz.title || "Untitled quiz"}</h1><p>{quiz.course}, {semesterLabel(quiz.semester)}. Created by {quiz.admin.email}.</p><div className="row wrap"><QuizState state={quizState(quiz)} /><Link className="button" href={"/admin/platform/attempts?" + new URLSearchParams({ quiz: quiz.id })}>View attempts</Link></div></header>
  <dl className="admin-facts">{[["Attempts", quiz.attempts.length], ["Average score", average === null ? "–" : average + "%"], ["Highest score", percents.length ? Math.max(...percents) + "%" : "–"], ["Lowest score", percents.length ? Math.min(...percents) + "%" : "–"], ["Time", quiz.durationMinutes + " min"], ["Total marks", quiz.totalMarks]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  {(quiz.description || quiz.instructions) && <section className="card stack"><h2>About this quiz</h2>{quiz.description && <p className="multiline">{quiz.description}</p>}{quiz.instructions && <p className="multiline">{quiz.instructions}</p>}</section>}
  <h2>{count(quiz.questions.length, "question")}</h2>{quiz.questions.map((question, index) => <section className="card stack" key={question.id}>
    <div className="row between"><strong>Question {index + 1}</strong><span className="badge">{questionTypes[question.type as keyof typeof questionTypes] ?? question.type}, {count(question.marks, "mark")}</span></div><CodeContent text={question.text} />
    {question.type === "BLANK" && <p>Accepted answers: {(JSON.parse(question.acceptedAnswers) as string[]).join(" / ")}</p>}
    {question.options.length > 0 && <ul className="admin-options">{question.options.map(option => <li key={option.id} className={option.correct ? "correct" : ""}><CodeContent text={option.text} />{option.correct && <strong>Correct</strong>}</li>)}</ul>}
  </section>)}</>;
}
