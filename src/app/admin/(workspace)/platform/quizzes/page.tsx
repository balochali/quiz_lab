import Link from "next/link";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { quizState, scoreOf } from "@/lib/platform-overview";
import { averageScore } from "@/lib/score-adjustments";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { count } from "@/lib/student-directory";
import { Pager, QuizState, ScoreMeter, filled } from "@/components/admin-parts";

const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 200) : "";
const pageSize = 50;
const states = ["Open", "Scheduled", "Closed", "Draft"];

export default async function PlatformQuizzes({ searchParams }: { searchParams: Promise<{ q?: string; lecturer?: string; state?: string; page?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const q = text(query.q), lecturer = text(query.lecturer), state = states.includes(text(query.state)) ? text(query.state) : "";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(query.page)) || 1));
  const [rows, staff] = await Promise.all([
    db.quiz.findMany({
      where: lecturer ? { adminId: lecturer } : {},
      select: { id: true, title: true, course: true, published: true, opensAt: true, expiresAt: true, closedAt: true, createdAt: true, admin: { select: { email: true } }, _count: { select: { questions: true } },
        attempts: { select: { obtainedMarks: true, adjustedMarks: true, totalMarks: true, submittedAt: true, gradingPending: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.admin.findMany({ select: { id: true, email: true }, orderBy: { email: "asc" } }),
  ]);
  const term = q.toLocaleLowerCase("en");
  const shown = rows.map(row => ({ ...row, state: quizState(row) })).filter(row => (!state || row.state === state) && (row.title + "\n" + row.course).toLocaleLowerCase("en").includes(term));
  const params = filled({ q, lecturer, state });
  return <><header className="admin-page-heading"><h1>All quizzes</h1><p>{count(shown.length, "quiz", "quizzes")}{Object.keys(params).length ? " match these filters. " : " across every lecturer and subject."}{Object.keys(params).length > 0 && <Link href="/admin/platform/quizzes">Clear filters</Link>}</p></header>
  <form className="admin-filters">
    <label>Quiz or subject<input type="search" name="q" defaultValue={q} /></label>
    <label>Lecturer<select name="lecturer" defaultValue={lecturer}><option value="">All lecturers</option>{staff.map(account => <option key={account.id} value={account.id}>{account.email}</option>)}</select></label>
    <label>Status<select name="state" defaultValue={state}><option value="">Any status</option>{states.map(value => <option key={value}>{value}</option>)}</select></label>
    <button>Apply</button>
  </form><section className="card admin-table-card"><div className="scroll"><table>
    <thead><tr><th>Quiz</th><th>Lecturer</th><th>Created</th><th>Status</th><th>Questions</th><th>Attempts</th><th>Average score</th></tr></thead>
    <tbody>{shown.slice((page - 1) * pageSize, page * pageSize).map(quiz => <tr key={quiz.id}><td><Link href={"/admin/platform/quizzes/" + quiz.id}>{quiz.title || "Untitled quiz"}</Link><small>{quiz.course}</small></td>
      <td>{quiz.admin.email}</td><td>{formatKarachiDateTime(quiz.createdAt)}</td><td><QuizState state={quiz.state} /></td><td>{quiz._count.questions}</td><td>{quiz.attempts.length}</td><td><ScoreMeter percent={averageScore(quiz.attempts.map(scoreOf))} /></td></tr>)}</tbody>
  </table>{!shown.length && <p className="empty">No matching quizzes.</p>}</div></section><Pager page={page} more={shown.length > page * pageSize} params={params} /></>;
}
