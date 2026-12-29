import assert from "node:assert/strict";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const origin = process.env.QUIZ_TEST_ORIGIN ?? "http://localhost:3000";
const tag = randomUUID();
const digits = () => String(randomInt(900000, 999999));
const roll = "ZZQ" + digits(), other = "ZZR" + digits();
const cookie = (account, prefix = "student:") => {
  const value = `${account.id}.${account.sessionVersion}.${Date.now() + 600000}`;
  return "student=" + value + "." + createHmac("sha256", process.env.SESSION_SECRET).update(prefix + value).digest("hex");
};
const page = (path, account, prefix) => fetch(origin + path, { redirect: "manual", headers: account ? { Cookie: cookie(account, prefix) } : {} });
const admin = await db.admin.create({ data: { email: tag + "@example.test", passwordHash: "test-fixture", verifiedAt: new Date() } });
try {
  const quiz = await db.quiz.create({ data: {
    adminId: admin.id, title: "Portal " + tag, course: "Portal subject", semester: "1", description: "", instructions: "", durationMinutes: 10, totalMarks: 2, published: true, showResults: false,
    questions: { create: { text: "Portal question?", position: 0, marks: 2, options: { create: ["Alpha-choice", "Bravo-choice", "Charlie-choice", "Delta-choice"].map((text, position) => ({ text, position, correct: position === 1 })) } } },
  }, include: { questions: { include: { options: true } } } });
  const join = async rollNumber => {
    const response = await fetch(origin + "/api/join/" + quiz.code, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Portal student", rollNumber, semester: "1" }) });
    return { status: response.status, cookie: response.headers.get("set-cookie")?.split(";")[0], data: await response.json() };
  };
  // A record typed with a space before accounts existed.
  const account = await db.studentAccount.create({ data: { rollNumber: roll, name: "Portal student", passwordHash: "test-fixture" } });
  const legacy = await db.student.create({ data: { rollNumber: roll.slice(0, 3) + " " + roll.slice(3), name: "Portal student", semester: "1", accountId: account.id } });
  const attempt = await db.quizAttempt.create({ data: { quizId: quiz.id, studentId: legacy.id, studentName: "Portal student", rollNumber: legacy.rollNumber, semester: "1", quizTitle: quiz.title, totalMarks: 2, obtainedMarks: 0, status: "SUBMITTED", submittedAt: new Date(), tokenHash: tag, endsAt: new Date(), questionOrder: "{}",
    answers: { create: { questionId: quiz.questions[0].id, optionId: quiz.questions[0].options.find(option => option.position === 0).id } } } });
  for (const typed of [roll, roll.toLowerCase(), roll.slice(0, 3) + "-" + roll.slice(3)]) assert.equal((await join(typed)).status, 409, "repeat attempt as " + typed);

  const started = await join(" " + other.slice(0, 3).toLowerCase() + " - " + other.slice(3));
  assert.equal(started.status, 200);
  assert.equal((await join(other)).status, 409);
  const second = await db.studentAccount.findUniqueOrThrow({ where: { rollNumber: other }, include: { students: { include: { attempts: true } } } });
  assert.equal(second.passwordHash, null);
  assert.equal(second.students[0].attempts[0].rollNumber, other);

  const target = async (...args) => { const response = await page(...args); return response.headers.get("location") ?? await response.text(); };
  assert.match(await target("/student"), /\/student\/login/);
  assert.match(await target("/student", account, ""), /\/student\/login/);
  assert.match(await target("/student", { ...account, sessionVersion: 9 }), /\/student\/login/);
  assert.match(await target("/student", second), /\/student\/password/);

  const detail = "/student/attempts/" + attempt.id;
  assert.ok((await target("/student", account)).includes("Not released yet"));
  let html = await target(detail, account);
  assert.ok(html.includes("has not released the marks") && !html.includes("Alpha-choice"));
  await db.quiz.update({ where: { id: quiz.id }, data: { resultsReleasedAt: new Date() } });
  html = await target(detail, account);
  assert.ok(html.includes("opens when this quiz closes") && !html.includes("Alpha-choice"));
  await db.quiz.update({ where: { id: quiz.id }, data: { closedAt: new Date() } });
  html = await target(detail, account);
  assert.ok(html.includes("Alpha-choice") && html.includes("Incorrect") && !html.includes("Bravo-choice"));
  await db.studentAccount.update({ where: { id: second.id }, data: { passwordHash: "test-fixture" } });
  html = await target(detail, second);
  assert.ok(!html.includes("Alpha-choice") && !html.includes("Portal question?"));
  console.log("Passed: roll number variants, repeat-attempt block, account creation, session checks, first password, release rules, hidden answer key, and separation between students.");
} finally {
  const attempts = { attempt: { quiz: { adminId: admin.id } } };
  await db.studentAnswer.deleteMany({ where: attempts });
  await db.violation.deleteMany({ where: attempts });
  await db.quizAttempt.deleteMany({ where: { quiz: { adminId: admin.id } } });
  await db.quiz.deleteMany({ where: { adminId: admin.id } });
  await db.student.deleteMany({ where: { account: { rollNumber: { in: [roll, other] } } } });
  await db.studentAccount.deleteMany({ where: { rollNumber: { in: [roll, other] } } });
  await db.admin.delete({ where: { id: admin.id } });
  await db.$disconnect();
}
