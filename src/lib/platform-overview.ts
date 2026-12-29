import "server-only";
import { db } from "./db";
import { quizLinkClosed, upcomingOpening } from "./quiz-schedule";
import { averageScore, finalMarks } from "./score-adjustments";
import { describeRecords } from "./student-directory";

type Marked = { obtainedMarks: number; adjustedMarks: number | null; totalMarks: number; submittedAt: Date | null; gradingPending: boolean };
/** Final marks count only after submission and any written-answer grading. */
export const scoreOf = (attempt: Marked) => ({ score: attempt.submittedAt && !attempt.gradingPending ? finalMarks(attempt) : null, total: attempt.totalMarks });
export const percentOf = (attempt: Marked) => averageScore([scoreOf(attempt)]);

export function quizState(quiz: { published: boolean; opensAt: Date | null; expiresAt: Date | null; closedAt: Date | null }) {
  if (!quiz.published) return "Draft";
  if (quizLinkClosed(quiz)) return "Closed";
  return upcomingOpening(quiz.opensAt) ? "Scheduled" : "Open";
}

const dayMs = 86400000;
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

export async function loadPlatformOverview() {
  const [staff, records, quizzes, attempts, subjects, recent] = await Promise.all([
    db.admin.findMany({ select: { role: true, suspended: true, verifiedAt: true } }),
    db.student.findMany({ select: { id: true, name: true, rollNumber: true, semester: true, _count: { select: { attempts: true } } } }),
    db.quiz.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, title: true, course: true, published: true, opensAt: true, expiresAt: true, closedAt: true, admin: { select: { email: true } } } }),
    db.quizAttempt.findMany({ select: { quizId: true, studentId: true, status: true, startedAt: true, submittedAt: true, gradingPending: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true } }),
    db.subject.count(),
    db.quizAttempt.findMany({ orderBy: { startedAt: "desc" }, take: 6, select: { id: true, studentName: true, rollNumber: true, quizTitle: true, status: true, startedAt: true, submittedAt: true, gradingPending: true, obtainedMarks: true, adjustedMarks: true, totalMarks: true } }),
  ]);
  const directory = describeRecords(records.map(({ _count, ...record }) => ({ ...record, attemptCount: _count.attempts })));
  const group = (name: string) => directory.filter(record => record.group === name).length;

  const today = new Date(dayKey(new Date()) + "T00:00:00+05:00").getTime();
  const daily = new Map<string, { attempts: number; students: Set<string> }>();
  for (const attempt of attempts) {
    const key = dayKey(attempt.startedAt);
    const value = daily.get(key) ?? { attempts: 0, students: new Set<string>() };
    value.attempts++; value.students.add(attempt.studentId); daily.set(key, value);
  }
  const label = (time: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short" }).format(time);
  const bucket = (start: number, length: number) => {
    const students = new Set<string>(); let total = 0;
    for (let day = 0; day < length; day++) { const value = daily.get(dayKey(new Date(start + day * dayMs))); total += value?.attempts ?? 0; value?.students.forEach(id => students.add(id)); }
    return { key: dayKey(new Date(start)), label: label(start), period: length === 1 ? label(start) : label(start) + " to " + label(start + (length - 1) * dayMs), attempts: total, students: students.size };
  };
  const series = (buckets: number, length: number) => Array.from({ length: buckets }, (_, index) => bucket(today - (buckets * length - 1 - index * length) * dayMs, length));

  return {
    lecturers: staff.filter(account => account.role === "LECTURER").length,
    administrators: staff.filter(account => account.role === "SUPER_ADMIN").length,
    suspended: staff.filter(account => account.suspended).length,
    unverified: staff.filter(account => account.role === "LECTURER" && !account.verifiedAt).length,
    records: { total: directory.length, taken: group("taken"), repeat: group("repeat"), none: group("none"), checkRoll: directory.filter(record => record.checkRoll).length, more: directory.filter(record => record.attemptCount > 1).length },
    subjects, attempts: attempts.length,
    pending: attempts.filter(attempt => attempt.gradingPending).length,
    outcomes: {
      submitted: attempts.filter(attempt => attempt.status === "SUBMITTED").length, expired: attempts.filter(attempt => attempt.status === "EXPIRED").length,
      terminated: attempts.filter(attempt => ["TAB_SWITCH", "FULLSCREEN_EXIT"].includes(attempt.status)).length, active: attempts.filter(attempt => attempt.status === "IN_PROGRESS").length,
    },
    average: averageScore(attempts.map(scoreOf)),
    lastActivity: recent[0]?.startedAt ?? null,
    activity: [{ name: "7 days", unit: "day", buckets: series(7, 1) }, { name: "30 days", unit: "day", buckets: series(30, 1) }, { name: "13 weeks", unit: "week", buckets: series(13, 7) }],
    quizzes: quizzes.map(quiz => {
      const own = attempts.filter(attempt => attempt.quizId === quiz.id);
      return { id: quiz.id, title: quiz.title, course: quiz.course, lecturer: quiz.admin.email, state: quizState(quiz), attempts: own.length, average: averageScore(own.map(scoreOf)) };
    }),
    recent: recent.map(attempt => ({ ...attempt, percent: percentOf(attempt) })),
  };
}
