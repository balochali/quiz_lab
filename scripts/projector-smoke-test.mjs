import assert from "node:assert/strict";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const origin = process.env.QUIZ_TEST_ORIGIN ?? "http://127.0.0.1:3018";
const tag = randomUUID();
const secretText = "PROJECTOR-ONLY-" + tag;
const cookie = id => { const value = id + "." + (Date.now() + 600000); return "lecturer=" + value + "." + createHmac("sha256", process.env.SESSION_SECRET).update(value).digest("hex"); };
const lecturer = suffix => db.admin.create({ data: { email: tag + suffix + "@example.test", passwordHash: "test-fixture", verifiedAt: new Date() } });
const admin = await lecturer("-a"), other = await lecturer("-b");
const roll = "ZZP" + randomInt(100000, 999999);
let quiz;
try {
  quiz = await db.quiz.create({ data: {
    adminId: admin.id, title: "Projector " + tag, course: "Projector subject", semester: "1", description: "", instructions: "", durationMinutes: 10, totalMarks: 6, published: true,
    projectorMode: true, randomQuestions: true, requireFullscreen: false, terminateOnTabSwitch: false,
    questions: { create: Array.from({ length: 6 }, (_, position) => ({ text: secretText + "-" + position, position, marks: 1, options: { create: ["Alpha-choice", "Bravo-choice", "Charlie-choice", "Delta-choice"].map((text, index) => ({ text, position: index, correct: index === 0 })) } })) },
  }, include: { questions: { orderBy: { position: "asc" } } } });
  const joined = await fetch(origin + "/api/join/" + quiz.code, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Projector student", rollNumber: roll, semester: "1" }) });
  assert.equal(joined.status, 200);
  const student = { Cookie: joined.headers.get("set-cookie").split(";")[0], "Content-Type": "application/json" };
  const { id } = await joined.json();
  for (const path of ["/api/attempt/" + id, "/quiz/" + id, "/join/" + quiz.code]) {
    const body = await (await fetch(origin + path, { headers: student })).text();
    assert.ok(!body.includes(secretText), "question text leaked to the student through " + path);
  }
  const state = await (await fetch(origin + "/api/attempt/" + id, { headers: student })).json();
  assert.equal(state.policy.projectorMode, true);
  assert.equal(state.questions[0].options[0].text, "Alpha-choice");
  assert.deepEqual(state.questions.map(question => question.id), quiz.questions.map(question => question.id), "question numbers must match the projector");
  const context = { visibility: "visible", hasFocus: true, fullscreen: false };
  for (const event of [{ type: "BLUR", context }, { type: "FOCUS", context: { ...context, awayMs: 4321 } }]) assert.equal((await fetch(origin + "/api/attempt/" + id, { method: "POST", headers: student, body: JSON.stringify(event) })).status, 200);
  const review = await (await fetch(origin + "/admin/results/" + id, { headers: { Cookie: cookie(admin.id) } })).text();
  assert.ok(review.includes("Every time this student left the quiz") && review.includes("4 seconds") && review.includes("Used another window, app or dialog"));
  const screen = await (await fetch(origin + "/admin/projector/" + quiz.id, { headers: { Cookie: cookie(admin.id) } })).text();
  assert.ok(screen.includes(secretText + "-0"));
  assert.ok(!screen.includes("Alpha-choice"), "options must not appear on the projector");
  assert.equal((await fetch(origin + "/admin/projector/" + quiz.id, { redirect: "manual" })).status, 307);
  assert.ok(!(await (await fetch(origin + "/admin/projector/" + quiz.id, { headers: { Cookie: cookie(other.id) } })).text()).includes(secretText));
  console.log("Passed: question text stays off student devices, matching question order, measured exit time, and a lecturer-only projector screen.");
} finally {
  if (quiz) {
    const attempts = { attempt: { quizId: quiz.id } };
    await db.violation.deleteMany({ where: attempts }); await db.studentAnswer.deleteMany({ where: attempts });
    await db.quizAttempt.deleteMany({ where: { quizId: quiz.id } }); await db.option.deleteMany({ where: { question: { quizId: quiz.id } } }); await db.question.deleteMany({ where: { quizId: quiz.id } }); await db.quiz.delete({ where: { id: quiz.id } });
  }
  await db.student.deleteMany({ where: { rollNumber: roll } }); await db.studentAccount.deleteMany({ where: { rollNumber: roll } });
  await db.admin.deleteMany({ where: { id: { in: [admin.id, other.id] } } });
  await db.$disconnect();
}
