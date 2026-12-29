import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { statuses } from "@/lib/quiz-schema";
import { settleExpired } from "@/lib/attempt";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { finalMarks, matchesStudent } from "@/lib/score-adjustments";
import { percentOf } from "@/lib/platform-overview";
import { count } from "@/lib/student-directory";
import { AttemptStatus, Pager, ScoreMeter, filled } from "@/components/admin-parts";

const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 150) : "";
const pageSize = 50;
function statusFilter(status: string): Prisma.QuizAttemptWhereInput {
  if (status === "PENDING") return { gradingPending: true };
  if (status === "TERMINATED") return { status: { in: ["TAB_SWITCH", "FULLSCREEN_EXIT"] } };
  return Object.hasOwn(statuses, status) ? { status } : {};
}

export default async function AllAttempts({ searchParams }: { searchParams: Promise<{ student?: string; quiz?: string; page?: string; q?: string; status?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const student = text(query.student), quiz = text(query.quiz), q = text(query.q), status = text(query.status);
  const page = Math.max(1, Math.min(100000, Math.floor(Number(query.page)) || 1));
  await settleExpired();
  const [candidates, quizzes, person] = await Promise.all([
    db.quizAttempt.findMany({ where: { ...(student ? { studentId: student } : {}), ...(quiz ? { quizId: quiz } : {}), ...statusFilter(status) }, select: { id: true, studentName: true, rollNumber: true }, orderBy: { startedAt: "desc" } }),
    db.quiz.findMany({ where: { published: true }, select: { id: true, title: true }, orderBy: { createdAt: "desc" } }),
    student ? db.student.findUnique({ where: { id: student }, select: { name: true } }) : null,
  ]);
  const matches = candidates.filter(attempt => matchesStudent(attempt, q));
  const attempts = await db.quizAttempt.findMany({ where: { id: { in: matches.slice((page - 1) * pageSize, page * pageSize).map(attempt => attempt.id) } },
    select: { id: true, studentName: true, rollNumber: true, quizTitle: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true,
      status: true, startedAt: true, submittedAt: true, gradingPending: true, quiz: { select: { admin: { select: { email: true } } } }, _count: { select: { violations: true } } },
    orderBy: { startedAt: "desc" } });
  const params = filled({ student, quiz, q, status });
  return <><header className="admin-page-heading"><h1>{person ? "Attempts by " + person.name : "All attempts"}</h1><p>{count(matches.length, "attempt")}{Object.keys(params).length ? " match these filters. " : ", newest first. "}{Object.keys(params).length > 0 && <Link href="/admin/platform/attempts">Clear filters</Link>}</p></header>
    <form className="admin-filters">{student && <input type="hidden" name="student" value={student} />}
      <label>Name or roll number<input type="search" name="q" defaultValue={q} /></label>
      <label>Quiz<select name="quiz" defaultValue={quiz}><option value="">All quizzes</option>{quizzes.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label>Status<select name="status" defaultValue={status}><option value="">Any status</option><option value="PENDING">Awaiting grading</option><option value="TERMINATED">Ended for leaving the quiz</option><option value="SUBMITTED">Submitted</option><option value="EXPIRED">Time expired</option><option value="IN_PROGRESS">In progress</option></select></label>
      <button>Apply</button></form>
    <section className="card admin-table-card"><div className="scroll"><table>
    <thead><tr><th>Student</th><th>Quiz</th><th>Started</th><th>Status</th><th>Score</th><th>Monitoring events</th></tr></thead>
    <tbody>{attempts.map(a => <tr key={a.id}><td><Link href={"/admin/platform/attempts/" + a.id}>{a.studentName}</Link><small>{a.rollNumber}</small></td>
      <td>{a.quizTitle}<small>{a.quiz.admin.email}</small></td><td>{formatKarachiDateTime(a.startedAt)}</td><td><AttemptStatus status={a.status} pending={a.gradingPending} /></td>
      <td><ScoreMeter percent={percentOf(a)} detail={finalMarks(a) + " / " + a.totalMarks} /></td><td>{a._count.violations}</td></tr>)}</tbody></table>{!attempts.length && <p className="empty">No attempts found.</p>}</div>
    </section><Pager page={page} more={matches.length > page * pageSize} params={params} /></>;
}
