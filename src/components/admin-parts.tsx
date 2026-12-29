import Link from "next/link";
import { statusLabel } from "@/lib/quiz-schema";

export function AttemptStatus({ status, pending }: { status: string; pending?: boolean }) {
  const tone = pending || status === "EXPIRED" ? "warn" : status === "SUBMITTED" ? "good" : status === "IN_PROGRESS" ? "info" : "bad";
  return <span className={"admin-pill admin-pill-" + tone}>{pending ? "Awaiting grading" : statusLabel(status)}</span>;
}
export function QuizState({ state }: { state: string }) {
  return <span className={"admin-pill admin-pill-" + (state === "Open" ? "good" : state === "Scheduled" ? "info" : "plain")}>{state}</span>;
}
export function ScoreMeter({ percent, detail }: { percent: number | null; detail?: string }) {
  if (percent === null) return <span className="muted">No marks yet</span>;
  return <span className="admin-meter"><span><b>{percent}%</b>{detail && <small>{detail}</small>}</span><i role="presentation"><i style={{ width: Math.max(0, Math.min(100, percent)) + "%" }} /></i></span>;
}
export function Pager({ page, more, params }: { page: number; more: boolean; params: Record<string, string> }) {
  if (page === 1 && !more) return null;
  const href = (to: number) => "?" + new URLSearchParams({ ...params, page: String(to) });
  return <nav className="row" aria-label="Pages">{page > 1 && <Link className="button" href={href(page - 1)}>Previous</Link>}<span className="muted">Page {page}</span>{more && <Link className="button" href={href(page + 1)}>Next</Link>}</nav>;
}
/** Search parameters without the empty ones. */
export function filled(params: Record<string, string>) { return Object.fromEntries(Object.entries(params).filter(([, value]) => value)); }
