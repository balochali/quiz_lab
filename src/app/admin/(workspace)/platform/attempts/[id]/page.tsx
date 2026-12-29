import Link from "next/link";
import { finalMarks } from "@/lib/score-adjustments";
import { MonitoringTimeline } from "@/components/monitoring-timeline";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { answerScore } from "@/lib/grading";
import { percentOf } from "@/lib/platform-overview";
import { semesterLabel } from "@/lib/student-directory";
import { ScoreRing } from "@/components/score-ring";
import { CodeContent } from "@/components/code-content";
import { AttemptStatus } from "@/components/admin-parts";
export default async function AttemptDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperAdmin();
  const attempt = await db.quizAttempt.findUnique({ where: { id: (await params).id }, select: {
    studentName: true, rollNumber: true, semester: true, quizTitle: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true,
    status: true, gradingPending: true, startedAt: true, submittedAt: true, quiz: { select: { _count: { select: { questions: true } } } },
    answers: { orderBy: { question: { position: "asc" } }, select: { id: true, textAnswer: true, awardedMarks: true, question: { select: { text: true, position: true, marks: true, type: true, acceptedAnswers: true } }, option: { select: { text: true, correct: true } } } },
    violations: { select: { id: true, type: true, createdAt: true, details: true }, orderBy: { createdAt: "asc" } },
  } });
  if (!attempt) notFound();
  return <><header className="admin-page-heading"><Link href="/admin/platform/attempts">← All attempts</Link><h1>{attempt.studentName}</h1><p>{attempt.rollNumber}, {semesterLabel(attempt.semester)}. {attempt.quizTitle}</p></header>
  <section className="card admin-attempt-summary"><ScoreRing percent={percentOf(attempt)} label="Score" />
    <dl className="admin-facts"><div><dt>Marks</dt><dd>{attempt.gradingPending ? "Awaiting grading" : attempt.submittedAt ? finalMarks(attempt) + " / " + attempt.totalMarks : "–"}</dd></div><div><dt>Status</dt><dd><AttemptStatus status={attempt.status} pending={attempt.gradingPending} /></dd></div><div><dt>Questions with a saved answer</dt><dd>{attempt.answers.length} of {attempt.quiz._count.questions}</dd></div><div><dt>Started</dt><dd>{formatKarachiDateTime(attempt.startedAt)}</dd></div><div><dt>Finished</dt><dd>{attempt.submittedAt ? formatKarachiDateTime(attempt.submittedAt) : "–"}</dd></div></dl>
  </section><section className="card stack"><h2>Saved answers</h2>{!attempt.answers.length && <p>No answers were saved.</p>}{attempt.answers.map(answer => {
    const pending = answer.question.type === "THEORY" && answer.awardedMarks === null;
    const score = pending ? null : answerScore(answer);
    return <article className="admin-answer" key={answer.id}>
      <div className="row between"><strong>Question {answer.question.position + 1}</strong><span className={"admin-pill admin-pill-" + (score === null ? "warn" : score === answer.question.marks ? "good" : score > 0 ? "warn" : "bad")}>{score === null ? "Awaiting grading" : score + " / " + answer.question.marks}</span></div>
      <CodeContent text={answer.question.text} /><div className="admin-given"><small>Student&apos;s answer</small><CodeContent text={answer.option?.text ?? answer.textAnswer ?? ""} /></div>
    </article>;
  })}</section><MonitoringTimeline events={attempt.violations} finished={attempt.status !== "IN_PROGRESS"} /></>;
}
