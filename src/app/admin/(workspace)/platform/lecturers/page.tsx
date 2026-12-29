import { AdminUserCard } from "@/components/admin-user-card";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { lecturerPermissions } from "@/lib/permissions";
import { count } from "@/lib/student-directory";
import { Pager, filled } from "@/components/admin-parts";
import { updateLecturer } from "./actions";

export default async function Lecturers({ searchParams }: { searchParams: Promise<{ q?: string; saved?: string; page?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 200) : "";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(query.page)) || 1));
  const accounts = await db.admin.findMany({ where: { email: { contains: q.toLowerCase() } },
    select: { id: true, email: true, role: true, verifiedAt: true, suspended: true, canCreateQuizzes: true,
      canPublishQuizzes: true, canExportResults: true, canCorrectMarks: true, subjects: { select: { name: true }, orderBy: { name: "asc" } },
      quizzes: { select: { published: true, _count: { select: { attempts: true } } } } },
    orderBy: [{ role: "desc" }, { email: "asc" }], skip: (page - 1) * 25, take: 26 });
  return <><header className="admin-page-heading"><h1>Lecturers</h1><p>Everyone who can teach on QuizLab, and what each account is allowed to do.</p></header><form className="admin-filters"><label>Email address<input type="search" name="q" defaultValue={q} /></label><button>Search</button></form>
    {query.saved === "1" && <p className="notice" role="status">Lecturer access updated.</p>}
    {accounts.length === 0 && <p className="card empty">No matching lecturers.</p>}
    <div className="admin-user-grid">{accounts.slice(0, 25).map((account, index) => {
      const administrator = account.role === "SUPER_ADMIN";
      const attempts = account.quizzes.reduce((sum, quiz) => sum + quiz._count.attempts, 0);
      return <AdminUserCard key={account.id} title={account.email} subtitle={administrator ? "Administrator" : "Lecturer"} status={account.suspended ? "Suspended" : account.verifiedAt ? "Verified" : "Pending verification"} metrics={[{ label: account.subjects.length === 1 ? "subject" : "subjects", value: account.subjects.length }, { label: account.quizzes.length === 1 ? "quiz" : "quizzes", value: account.quizzes.length }, { label: attempts === 1 ? "attempt" : "attempts", value: attempts }]} tone={index}>
        <p>{account.verifiedAt ? "Email verified" : "Awaiting confirmation"}. {count(account.quizzes.length, "quiz", "quizzes")}, {account.quizzes.filter(quiz => quiz.published).length} published.</p>
        <div className="admin-user-metrics">{account.subjects.length ? account.subjects.map(subject => <span key={subject.name}>{subject.name}</span>) : <span>No subjects added yet</span>}</div>
        {administrator ? <p className="notice">Administrators have full access, so there are no permissions to set.</p> : <form className="stack admin-permission-form" action={updateLecturer.bind(null, account.id)}>
          <label className="check"><input type="checkbox" name="suspended" defaultChecked={account.suspended} /> Suspend lecturer access and new student starts</label>
          <div className="field-grid">{Object.entries(lecturerPermissions).map(([key, label]) => <label className="check" key={key}>
            <input type="checkbox" name={key} defaultChecked={account[key as keyof typeof lecturerPermissions]} /> {label}
          </label>)}</div>
          <button className="primary">Save lecturer access</button>
        </form>}
        <Link href={"/admin/platform/quizzes?" + new URLSearchParams({ lecturer: account.id })}>View their quizzes</Link>
      </AdminUserCard>;
    })}</div>
    <Pager page={page} more={accounts.length > 25} params={filled({ q })} />
  </>;
}
