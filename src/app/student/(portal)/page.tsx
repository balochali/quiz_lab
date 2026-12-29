import type { Metadata } from "next";
import { averageScore } from "@/lib/score-adjustments";
import { ScoreRing } from "@/components/score-ring";
import { StudentAvatar } from "@/components/student-forms";
import { StudentSubjects } from "@/components/student-subjects";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { statusLabel } from "@/lib/quiz-schema";
import { requireStudent } from "@/lib/student-auth";
import { studentAttempts } from "@/lib/student-results";

export const metadata: Metadata = { title: "My results · QuizLab" };

export default async function StudentHome() {
  const account = await requireStudent();
  const attempts = await studentAttempts(account.id);
  const subjects = new Set(attempts.map(attempt => attempt.course)).size;
  return <>
    <header className="student-hero"><StudentAvatar large photo={account.photo} name={account.name} />
      <div><p>{account.rollNumber}</p><h1>{account.name}</h1><p>{subjects} {subjects === 1 ? "subject" : "subjects"} · {attempts.length} {attempts.length === 1 ? "quiz attempt" : "quiz attempts"}</p></div>
      {attempts.length > 0 && <figure><ScoreRing percent={averageScore(attempts)} label="Overall average" /><figcaption>Average of released marks</figcaption></figure>}
    </header>
    {!attempts.length && <section className="card empty"><h2>No quizzes yet</h2><p>Your quizzes and marks appear here after you take one.</p></section>}
    <StudentSubjects attempts={attempts.map(item => ({
      id: item.id, title: item.title, course: item.course, score: item.score, total: item.total, finished: item.status !== "IN_PROGRESS",
      detail: formatKarachiDateTime(item.date) + " · " + statusLabel(item.status),
      pendingLabel: item.status === "IN_PROGRESS" ? "Not finished" : item.gradingPending ? "Awaiting grading" : "Not released yet",
    }))} />
  </>;
}
