"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { adminId } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentRecord } from "@/lib/student-record";

async function authorisedActor() {
  const actorId = await adminId();
  if (!actorId) return { error: "Your session expired. Sign in again." as const };
  const actor = await db.admin.findUniqueOrThrow({ where: { id: actorId }, select: { role: true, canCorrectMarks: true } });
  if (actor.role !== "SUPER_ADMIN" && !actor.canCorrectMarks) return { error: "Attempt corrections are disabled for your account." as const };
  return { actorId };
}

function refreshAttemptViews(attemptId: string) {
  revalidatePath("/admin/results");
  revalidatePath("/admin/results/" + attemptId);
  revalidatePath("/admin/quizzes/[id]/leaderboard", "page");
  revalidatePath("/admin/platform", "layout");
}

export async function updateAttemptIdentity(input: unknown) {
  const permission = await authorisedActor();
  if ("error" in permission) return permission;
  const parsed = z.object({
    attemptId: z.string().min(1),
    studentName: z.string().trim().min(1, "Enter the student name.").max(150),
    rollNumber: z.string().trim().min(1, "Enter the roll number.").max(80),
    expectedName: z.string().max(150),
    expectedRollNumber: z.string().max(80),
  }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;
  try {
    const updated = await db.$transaction(async tx => {
      const attempt = await tx.quizAttempt.findFirst({ where: { id: data.attemptId, quiz: { adminId: permission.actorId } }, select: { id: true, status: true, studentName: true, rollNumber: true, semester: true } });
      if (!attempt) return { error: "Student attempt not found." };
      if (attempt.status === "IN_PROGRESS") return { error: "Wait until this attempt has ended before changing student details." };
      if (attempt.studentName !== data.expectedName || attempt.rollNumber !== data.expectedRollNumber) return { error: "Student details changed since this form opened. Refresh results and try again." };
      // Move the attempt to the student who owns the corrected roll number, so it appears in their account.
      const person = await studentRecord(tx, { name: data.studentName, rollNumber: data.rollNumber, semester: attempt.semester });
      await tx.quizAttempt.update({ where: { id: attempt.id }, data: { studentName: data.studentName, rollNumber: person.rollNumber, studentId: person.id } });
      return { success: true as const };
    });
    if ("success" in updated) refreshAttemptViews(data.attemptId);
    return updated;
  } catch { return { error: "Could not update student details. The attempt was not changed." }; }
}

export async function deleteAttempt(input: unknown) {
  const permission = await authorisedActor();
  if ("error" in permission) return permission;
  const parsed = z.object({ attemptId: z.string().min(1), confirmation: z.literal("DELETE") }).safeParse(input);
  if (!parsed.success) return { error: "Type DELETE to confirm removing this attempt." };
  try {
    const deleted = await db.$transaction(async tx => {
      const attempt = await tx.quizAttempt.findFirst({ where: { id: parsed.data.attemptId, quiz: { adminId: permission.actorId } }, select: { id: true, status: true } });
      if (!attempt) return { error: "Student attempt not found." };
      if (attempt.status === "IN_PROGRESS") return { error: "An in-progress attempt cannot be removed." };
      await tx.studentAnswer.deleteMany({ where: { attemptId: attempt.id } });
      await tx.violation.deleteMany({ where: { attemptId: attempt.id } });
      await tx.quizAttempt.delete({ where: { id: attempt.id } });
      return { success: true as const };
    });
    if ("success" in deleted) refreshAttemptViews(parsed.data.attemptId);
    return deleted;
  } catch { return { error: "Could not remove this attempt. Refresh results and try again." }; }
}
