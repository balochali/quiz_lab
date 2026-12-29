import Link from "next/link";
import { Users, GraduationCap, ListChecks, Activity, ArrowUpRight, CircleAlert, CircleCheck } from "lucide-react";
import { loadPlatformOverview } from "@/lib/platform-overview";
import { requireSuperAdmin } from "@/lib/auth";
import { formatKarachiDateTime } from "@/lib/monitoring";
import { count } from "@/lib/student-directory";
import { ActivityChart } from "@/components/admin-charts";
import { AttemptStatus, QuizState, ScoreMeter } from "@/components/admin-parts";

export default async function PlatformOverview() {
  await requireSuperAdmin();
  const { lecturers, administrators, suspended, unverified, records, subjects, attempts, pending, outcomes, average, lastActivity, activity, quizzes, recent } = await loadPlatformOverview();
  const open = quizzes.filter(quiz => quiz.state === "Open").length;
  const drafts = quizzes.filter(quiz => quiz.state === "Draft").length;
  const groups = [
    { key: "taken", label: "Took a quiz", value: records.taken, note: records.more ? count(records.more, "student") + " took more than one" : "Matched to at least one attempt" },
    { key: "repeat", label: "Possible repeat entries", value: records.repeat, note: "Same person, typed a second way" },
    { key: "none", label: "No attempt on record", value: records.none, note: "No quiz attempt is saved for them" },
  ];
  const tasks = [
    { show: pending, text: count(pending, "attempt") + " waiting for written answers to be graded", href: "attempts?status=PENDING" },
    { show: records.repeat, text: count(records.repeat, "possible repeat student entry", "possible repeat student entries"), href: "students?show=repeat" },
    { show: records.checkRoll, text: count(records.checkRoll, "roll number") + " not in the usual format", href: "students?show=roll" },
    { show: outcomes.terminated, text: count(outcomes.terminated, "attempt") + " ended for leaving the quiz", href: "attempts?status=TERMINATED" },
    { show: unverified, text: count(unverified, "lecturer") + " yet to confirm their email", href: "lecturers" },
    { show: suspended, text: count(suspended, "suspended account"), href: "lecturers" },
    { show: drafts, text: count(drafts, "quiz", "quizzes") + " still in draft", href: "quizzes?state=Draft" },
  ].filter(task => task.show);
  return <>
    <header className="admin-page-heading"><h1>Campus overview</h1><p>Everyone and every quiz on QuizLab, in one place.</p></header>
    <section className="admin-dashboard-metrics" aria-label="Totals">{[
      { label: "Students took a quiz", value: records.taken, href: "students?show=taken", Icon: Users, note: "of " + count(records.total, "student record") },
      { label: "Quiz attempts", value: attempts, href: "attempts", Icon: Activity, note: average === null ? "No marks yet" : "Average score " + average + "%" },
      { label: quizzes.length === 1 ? "Quiz" : "Quizzes", value: quizzes.length, href: "quizzes", Icon: ListChecks, note: open + " open now, across " + count(subjects, "subject") },
      { label: "Teaching accounts", value: lecturers + administrators, href: "lecturers", Icon: GraduationCap, note: count(lecturers, "lecturer") + ", " + count(administrators, "administrator") },
    ].map(({ label, value, href, Icon, note }, index) => <Link key={label} href={"/admin/platform/" + href} className={"admin-stat admin-user-tone-" + index}><span className="row between"><Icon size={23} /><ArrowUpRight size={17} /></span><strong>{value}</strong><span>{label}</span><small>{note}</small></Link>)}</section>
    <div className="admin-split">
      <section className="card admin-records"><div><h2>Who is in the {records.total} student records?</h2><p className="muted">A record is saved each time a new roll number is typed, so a spelling difference adds an extra one.</p></div>
        <div className="admin-segments" role="img" aria-label={groups.map(group => group.label + ": " + group.value).join(", ")}>{groups.map(group => group.value > 0 && <i key={group.key} className={"admin-segment-" + group.key} style={{ flexGrow: group.value }} />)}</div>
        <ul>{groups.map(group => <li key={group.key}><Link href={"/admin/platform/students?show=" + group.key}><i className={"admin-segment-" + group.key} /><span><strong>{group.label}</strong><small>{group.note}</small></span><b>{group.value}</b></Link></li>)}</ul>
      </section>
      <section className="card admin-tasks"><h2>Needs a look</h2>{tasks.length ? <ul>{tasks.map(task => <li key={task.text}><Link href={"/admin/platform/" + task.href}><CircleAlert size={18} /><span>{task.text}</span><ArrowUpRight size={16} /></Link></li>)}</ul> : <p className="row"><CircleCheck size={20} /> Nothing needs your attention.</p>}</section>
    </div>
    <div className="admin-split">
      <ActivityChart series={activity} lastActivity={lastActivity && formatKarachiDateTime(lastActivity)} />
      <section className="card admin-outcomes"><h2>How attempts ended</h2><dl>{[["Submitted by the student", outcomes.submitted], ["Time ran out", outcomes.expired], ["Ended for leaving the quiz", outcomes.terminated], ["Still in progress", outcomes.active]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
    </div>
    <section className="card admin-table-card"><div className="row between"><h2>Quiz results</h2><Link href="/admin/platform/quizzes">All quizzes</Link></div><div className="scroll"><table><thead><tr><th>Quiz</th><th>Lecturer</th><th>Status</th><th>Attempts</th><th>Average score</th></tr></thead>
      <tbody>{quizzes.slice(0, 6).map(quiz => <tr key={quiz.id}><td><Link href={"/admin/platform/quizzes/" + quiz.id}>{quiz.title}</Link><small>{quiz.course}</small></td><td>{quiz.lecturer}</td><td><QuizState state={quiz.state} /></td><td>{quiz.attempts}</td><td><ScoreMeter percent={quiz.average} /></td></tr>)}</tbody></table>{!quizzes.length && <p className="empty">No quizzes yet.</p>}</div></section>
    <section className="card admin-table-card"><div className="row between"><h2>Latest attempts</h2><Link href="/admin/platform/attempts">All attempts</Link></div><div className="scroll"><table><thead><tr><th>Student</th><th>Quiz</th><th>Started</th><th>Status</th><th>Score</th></tr></thead>
      <tbody>{recent.map(attempt => <tr key={attempt.id}><td><Link href={"/admin/platform/attempts/" + attempt.id}>{attempt.studentName}</Link><small>{attempt.rollNumber}</small></td><td>{attempt.quizTitle}</td><td>{formatKarachiDateTime(attempt.startedAt)}</td><td><AttemptStatus status={attempt.status} pending={attempt.gradingPending} /></td><td><ScoreMeter percent={attempt.percent} /></td></tr>)}</tbody></table>{!recent.length && <p className="empty">No attempts yet.</p>}</div></section>
  </>;
}
