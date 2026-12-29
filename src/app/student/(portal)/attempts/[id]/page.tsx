import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, CircleDot, MinusCircle, XCircle } from "lucide-react";
import { ScoreRing } from "@/components/score-ring";
import { AnswerTabs } from "@/components/answer-tabs";
import { CodeContent } from "@/components/code-content";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { statusLabel } from "@/lib/quiz-schema";
import { requireStudent } from "@/lib/student-auth";
import { studentAttempt } from "@/lib/student-results";

const outcomes = {
  correct: { label: "Correct", Icon: CheckCircle2 }, incorrect: { label: "Incorrect", Icon: XCircle },
  partial: { label: "Partial marks", Icon: CircleDot }, unanswered: { label: "Unanswered", Icon: MinusCircle },
};

export default async function StudentAttempt({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireStudent();
  const attempt = await studentAttempt(account.id, (await params).id);
  if (!attempt) notFound();
  const count = (state: string) => attempt.questions?.filter(question => question.state === state).length ?? 0;
  return <>
    <header><Link href="/student">← My results</Link><p className="eyebrow">{attempt.course}</p><h1>{attempt.title}</h1><p className="muted">{statusLabel(attempt.status)}{attempt.submittedAt && " · " + formatKarachiDateTime(attempt.submittedAt)}</p></header>
    <section className="card stack">
      {attempt.score !== null ? <div className="score-line"><ScoreRing percent={attempt.total > 0 ? Math.round(attempt.score * 100 / attempt.total) : null} label="Your score" /><div className="score">{attempt.score} / {attempt.total}</div></div> : <p className="notice">{attempt.gradingPending ? "Your written answers are awaiting grading." : "Your lecturer has not released the marks yet."}</p>}
      {attempt.adjusted && <p className="muted">Your lecturer adjusted the final marks, so they can differ from the question total.</p>}
      {attempt.questions && <p>{count("correct")} correct · {count("incorrect")} incorrect{count("partial") > 0 && " · " + count("partial") + " partial"} · {count("unanswered")} unanswered</p>}
      {attempt.score !== null && !attempt.questions && <p className="notice">The question review opens when this quiz closes for everyone.</p>}
    </section>
    {attempt.questions && <section className="card stack result-answer-section"><h2>Question review</h2>
      <AnswerTabs states={attempt.questions.map(question => question.state)}>{attempt.questions.map((question, index) => {
        const { label, Icon } = outcomes[question.state];
        return <article className={"question-editor stack answer-review answer-review-" + question.state} key={question.id}>
          <div className="row between wrap"><span className="answer-number">Question {index + 1}</span><span className="answer-outcome"><Icon size={17} />{label} · {question.score} / {question.marks} marks</span></div>
          <h3><CodeContent text={question.text} /></h3>
          <div className="answer-student multiline"><span className="eyebrow">Your answer</span><p><CodeContent text={question.answer ?? "Unanswered"} /></p></div>
        </article>;
      })}</AnswerTabs></section>}
  </>;
}
