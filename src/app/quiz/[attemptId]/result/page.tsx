import { notFound, redirect } from "next/navigation";
import { AwaitingResults } from "@/components/awaiting-results";
import { Confetti } from "@/components/confetti";
import { ScoreRing } from "@/components/score-ring";
import { studentState } from "@/lib/attempt";
import { statusLabel } from "@/lib/quiz-schema";

export default async function Result({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const state = await studentState(attemptId);
  if (!state) notFound();
  if (state.phase === "active") redirect("/quiz/" + attemptId);
  return <main className="narrow card">
    <p className="eyebrow">Attempt complete</p><h1>{statusLabel(state.status)}</h1>
    <p>{state.title}</p>
    <p>{state.gradingPending ? "Your answers have been submitted. Written responses are awaiting lecturer grading." : "Your saved answers have been graded."}</p>
    {state.result ? <div className="score-line"><ScoreRing percent={state.result.total > 0 ? Math.round(state.result.score * 100 / state.result.total) : null} label="Your score" /><div className="score">{state.result.score} / {state.result.total}</div>
      {state.result.total > 0 && state.result.score / state.result.total >= .75 && <Confetti />}</div> : <AwaitingResults gradingPending={state.gradingPending} />}
  </main>;
}

