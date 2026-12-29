import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { statusLabel } from "@/lib/quiz-schema";
import { requireStudent } from "@/lib/student-auth";
import { studentAttempts } from "@/lib/student-results";
import { subjectStyle } from "@/lib/subject-style";

export const metadata: Metadata = { title: "My results · QuizLab" };

export default async function StudentHome() {
  const account = await requireStudent();
  const attempts = await studentAttempts(account.id);
  const subjects = new Map<string, typeof attempts>();
  for (const attempt of attempts) subjects.set(attempt.course, [...(subjects.get(attempt.course) ?? []), attempt]);
  return <>
    <header><p className="eyebrow">{account.rollNumber}</p><h1>{account.name}</h1><p className="muted">{subjects.size} {subjects.size === 1 ? "subject" : "subjects"} · {attempts.length} {attempts.length === 1 ? "quiz attempt" : "quiz attempts"}</p></header>
    {!attempts.length && <section className="card empty"><h2>No quizzes yet</h2><p>Your quizzes and marks appear here after you take one.</p></section>}
    {[...subjects].map(([course, items]) => {
      const { Icon, theme } = subjectStyle(course);
      return <section className={"subject-card subject-" + theme + " student-subject"} key={course}>
        <header className="row between wrap"><h2 className="row"><Icon size={24} /> {course}</h2><span>{items.length} {items.length === 1 ? "attempt" : "attempts"}</span></header>
        <ul>{items.map(item => <li key={item.id}>
          <div><strong>{item.title}</strong><small>{formatKarachiDateTime(item.date)} · {statusLabel(item.status)}</small></div>
          <span className="student-score">{item.score !== null ? item.score + " / " + item.total : item.status === "IN_PROGRESS" ? "Not finished" : item.gradingPending ? "Awaiting grading" : "Not released yet"}</span>
          {item.status !== "IN_PROGRESS" && <Link className="button" href={"/student/attempts/" + item.id}>View quiz <ArrowRight size={16} /></Link>}
        </li>)}</ul>
      </section>;
    })}
  </>;
}
