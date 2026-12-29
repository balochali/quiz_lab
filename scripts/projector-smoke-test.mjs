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
const extraRolls = [1, 2].map(step => "ZZP" + (100000 + (Number(roll.slice(3)) - 100000 + step) % 900000));
let quiz;
try {
  quiz = await db.quiz.create({ data: {
    adminId: admin.id, title: "Projector " + tag, course: "Projector subject", semester: "1", description: "", instructions: "", durationMinutes: 10, totalMarks: 6, published: true,
    projectorMode: true, randomQuestions: true, randomOptions: false, requireFullscreen: false, terminateOnTabSwitch: false,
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
  // Option order must differ between students even with the separate shuffle setting off.
  const orders = [state];
  for (const extra of extraRolls) {
    const response = await fetch(origin + "/api/join/" + quiz.code, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Projector student", rollNumber: extra, semester: "1" }) });
    assert.equal(response.status, 200);
    const headers = { Cookie: response.headers.get("set-cookie").split(";")[0] }, other = "/api/attempt/" + (await response.json()).id;
    const first = await (await fetch(origin + other, { headers })).json();
    assert.deepEqual((await (await fetch(origin + other, { headers })).json()).questions, first.questions, "a student's option order must not change on reload");
    orders.push(first);
  }
  const sequence = item => item.questions.map(question => question.options.map(option => option.text).join());
  for (const item of orders) for (const question of item.questions) assert.deepEqual(question.options.map(option => option.text).sort(), ["Alpha-choice", "Bravo-choice", "Charlie-choice", "Delta-choice"]);
  assert.equal(new Set(orders.map(item => sequence(item).join("|"))).size, orders.length, "each student needs their own option order");
  // The correct option stays correct wherever it lands.
  for (const question of quiz.questions) {
    const shown = state.questions.find(item => item.id === question.id).options.find(option => option.text === "Alpha-choice");
    assert.equal((await fetch(origin + "/api/attempt/" + id, { method: "POST", headers: student, body: JSON.stringify({ type: "ANSWER", questionId: question.id, optionId: shown.id }) })).status, 200);
  }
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
  assert.equal((await fetch(origin + "/api/attempt/" + id, { method: "POST", headers: student, body: JSON.stringify({ type: "SUBMIT", context }) })).status, 200);
  assert.equal((await db.quizAttempt.findUniqueOrThrow({ where: { id } })).obtainedMarks, 6);
  console.log("Passed: question text stays off student devices, a separate option order per student with correct marking, matching question order, measured exit time, and a lecturer-only projector screen.");
} finally {
  if (quiz) {
    const attempts = { attempt: { quizId: quiz.id } };
    await db.violation.deleteMany({ where: attempts }); await db.studentAnswer.deleteMany({ where: attempts });
    await db.quizAttempt.deleteMany({ where: { quizId: quiz.id } }); await db.option.deleteMany({ where: { question: { quizId: quiz.id } } }); await db.question.deleteMany({ where: { quizId: quiz.id } }); await db.quiz.delete({ where: { id: quiz.id } });
  }
  const rolls = { in: [roll, ...extraRolls] };
  await db.student.deleteMany({ where: { rollNumber: rolls } }); await db.studentAccount.deleteMany({ where: { rollNumber: rolls } });
  await db.admin.deleteMany({ where: { id: { in: [admin.id, other.id] } } });
  await db.$disconnect();
}
