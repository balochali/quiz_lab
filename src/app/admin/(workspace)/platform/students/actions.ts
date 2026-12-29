"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Returns the account to the shared first-time password and signs the student out everywhere.
export async function resetStudentPassword(accountId: string) {
  await requireSuperAdmin();
  await db.studentAccount.updateMany({ where: { id: accountId }, data: { passwordHash: null, failedLogins: 0, lockedUntil: null, sessionVersion: { increment: 1 } } });
  revalidatePath("/admin/platform/students");
}
