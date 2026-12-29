import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { averageScore, matchesStudent } from "@/lib/score-adjustments";
import { percentOf, scoreOf } from "@/lib/platform-overview";
import { count, describeRecords, semesterLabel, semesterNumber } from "@/lib/student-directory";
import { ProfileDialog } from "@/components/profile-dialog";
import { AttemptStatus, Pager, ScoreMeter, filled } from "@/components/admin-parts";
import { resetStudentPassword } from "./actions";

const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 150) : "";
const pageSize = 50;

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; type?: string; show?: string; semester?: string; sort?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const q = text(query.q), semester = text(query.semester), type = query.type === "students" ? "students" : "";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(query.page)) || 1));
  const rows = await db.student.findMany({
    select: { id: true, name: true, rollNumber: true, semester: true, account: { select: { id: true, rollNumber: true, passwordHash: true } },
      attempts: { orderBy: { startedAt: "desc" }, select: { id: true, quizTitle: true, status: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true, submittedAt: true, gradingPending: true } } },
    orderBy: { rollNumber: "asc" },
  });
  const everyone = describeRecords(rows.map(row => ({ ...row, attemptCount: row.attempts.length }))).map(row => ({ ...row, average: averageScore(row.attempts.map(scoreOf)) }));
  const views = [
    { key: "", label: "All records", test: () => true },
    { key: "taken", label: "Took a quiz", test: (row: typeof everyone[number]) => row.group === "taken" },
    { key: "repeat", label: "Possible repeats", test: (row: typeof everyone[number]) => row.group === "repeat" },
    { key: "none", label: "No attempt", test: (row: typeof everyone[number]) => row.group === "none" },
    { key: "roll", label: "Check roll number", test: (row: typeof everyone[number]) => row.checkRoll },
  ];
  const view = views.find(item => item.key === query.show) ?? views[0];
  const sort = query.sort === "name" || query.sort === "score" ? query.sort : "";
  const semesters = [...new Set(everyone.map(row => semesterNumber(row.semester)))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const found = everyone.filter(row => (!semester || semesterNumber(row.semester) === semester) && matchesStudent({ studentName: row.name, rollNumber: row.rollNumber }, q));
  const shown = found.filter(view.test);
  if (sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  if (sort === "score") shown.sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
  const params = filled({ type, q, semester, sort });
  const students = shown.slice((page - 1) * pageSize, page * pageSize);
  return <><header className="admin-page-heading"><h1>Students</h1><p>{count(everyone.length, "record")}, {everyone.filter(row => row.group === "taken").length} with a quiz attempt. Open a student to see their results and sign-in.</p></header>
    <nav className="page-tabs" aria-label="Student groups">{views.map(item => <Link key={item.key} href={"?" + new URLSearchParams({ ...params, ...filled({ show: item.key }) })} aria-current={item === view ? "page" : undefined}>{item.label} <span className="badge">{found.filter(item.test).length}</span></Link>)}</nav>
    <form className="admin-filters">{type && <input type="hidden" name="type" value={type} />}{view.key && <input type="hidden" name="show" value={view.key} />}
      <label>Name or roll number<input type="search" name="q" defaultValue={q} /></label>
      <label>Semester<select name="semester" defaultValue={semester}><option value="">All semesters</option>{semesters.map(value => <option key={value} value={value}>{semesterLabel(value)}</option>)}</select></label>
      <label>Sort by<select name="sort" defaultValue={sort}><option value="">Roll number</option><option value="name">Name</option><option value="score">Highest average</option></select></label>
      <button>Apply</button></form>
    {view.key === "repeat" && <p className="notice">These records have no attempt, and their name or roll number closely matches a student who has one. Check before treating them as the same person.</p>}
    <section className="card admin-table-card"><div className="scroll"><table className="admin-people"><thead><tr><th>Student</th><th>Roll number</th><th>Semester</th><th>Quizzes</th><th>Average score</th><th>Sign-in</th></tr></thead><tbody>{students.map(student => {
      const signIn = !student.account ? "No account" : student.account.passwordHash ? "Own password" : "First-time password";
      return <tr key={student.id}><td><ProfileDialog title={student.name} subtitle="Student" status={student.rollNumber} triggerClassName="admin-row-open" trigger={<><span className="admin-initials">{student.name.replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span><span>{student.name}</span><ChevronRight size={16} /></>}>
        {student.sameAs && <p className="notice">Possibly the same person as {student.sameAs.name} ({student.sameAs.rollNumber}), who has a quiz attempt.</p>}
        <dl className="admin-profile-facts"><div><dt>Roll number</dt><dd>{student.rollNumber}</dd></div><div><dt>Semester</dt><dd>{semesterLabel(student.semester)}</dd></div><div><dt>Quiz attempts</dt><dd>{student.attemptCount}</dd></div><div><dt>Average score</dt><dd>{student.average === null ? "No marks yet" : student.average + "%"}</dd></div><div><dt>Student sign-in</dt><dd>{!student.account ? "No account: check the roll number" : student.account.rollNumber + " · " + signIn.toLowerCase()}</dd></div></dl>
        {student.account?.passwordHash && <form action={resetStudentPassword.bind(null, student.account.id)}><button>Reset to first-time password</button></form>}
        <h3>Recent quizzes</h3>{student.attempts.length ? student.attempts.slice(0, 3).map(attempt => <Link className="admin-recent-attempt" key={attempt.id} href={"/admin/platform/attempts/" + attempt.id}><strong>{attempt.quizTitle}</strong><AttemptStatus status={attempt.status} pending={attempt.gradingPending} /><ScoreMeter percent={percentOf(attempt)} /></Link>) : <p>No quiz attempts yet.</p>}
        {student.attemptCount > 0 && <Link className="button primary" href={"/admin/platform/attempts?" + new URLSearchParams({ student: student.id })}>View all attempts</Link>}
      </ProfileDialog>{student.sameAs && <small>May be {student.sameAs.rollNumber}</small>}</td>
        <td>{student.rollNumber}{student.checkRoll && <small className="admin-check">Check format</small>}</td><td>{semesterLabel(student.semester)}</td><td>{student.attemptCount}</td><td>{student.attemptCount ? <ScoreMeter percent={student.average} /> : <span className="muted">No attempt</span>}</td><td>{signIn}</td></tr>;
    })}</tbody></table>{!students.length && <p className="empty">No students match these filters.</p>}</div></section>
    <Pager page={page} more={shown.length > page * pageSize} params={{ ...params, ...filled({ show: view.key }) }} /></>;
}
