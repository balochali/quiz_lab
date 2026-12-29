"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { equal, hashPassword, sign, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkStudentLogin, currentStudent, defaultPassword, endStudentSession, startStudentSession } from "@/lib/student-auth";

export type FormState = { error?: string; saved?: string };

export async function studentSignIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ rollNumber: z.string().trim().min(1).max(80), password: z.string().min(1).max(256) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Enter your roll number and password." };
  const result = await checkStudentLogin(parsed.data.rollNumber, parsed.data.password);
  if ("error" in result) return { error: result.error };
  await startStudentSession(result.account);
  redirect(result.account.passwordHash ? "/student" : "/student/password");
}

export async function studentSignOut() {
  await endStudentSession();
  redirect("/student/login");
}

export async function changeStudentPassword(_: FormState, form: FormData): Promise<FormState> {
  const account = await currentStudent();
  if (!account) return { error: "Your session expired. Sign in again." };
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 256) return { error: "Choose a password with at least 8 characters." };
  if (password !== form.get("confirmPassword")) return { error: "The passwords do not match." };
  if (account.passwordHash && !verifyPassword(String(form.get("currentPassword") ?? "").slice(0, 256), account.passwordHash)) return { error: "Your current password is incorrect." };
  const initial = defaultPassword();
  if (password.toUpperCase() === account.rollNumber || (initial && equal(sign(password), sign(initial)))) return { error: "Choose a password that only you know." };
  const changed = await db.studentAccount.updateMany({
    where: { id: account.id, sessionVersion: account.sessionVersion },
    data: { passwordHash: hashPassword(password), sessionVersion: { increment: 1 } },
  });
  if (!changed.count) return { error: "Your account changed on another device. Sign in again." };
  await startStudentSession({ id: account.id, sessionVersion: account.sessionVersion + 1 });
  if (!account.passwordHash) redirect("/student");
  return { saved: "Password changed. Other devices have been signed out." };
}

export async function updateStudentProfile(_: FormState, form: FormData): Promise<FormState> {
  const account = await currentStudent();
  if (!account?.passwordHash) return { error: "Your session expired. Sign in again." };
  // The roll number is deliberately not accepted here.
  const parsed = z.object({
    name: z.string().trim().min(1, "Enter your name.").max(150),
    photo: z.string().max(200000, "Choose a smaller picture.").regex(/^(|data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2})$/, "Choose a valid picture."),
  }).safeParse({ name: form.get("name"), photo: form.get("photo") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.studentAccount.update({ where: { id: account.id }, data: { name: parsed.data.name, photo: parsed.data.photo || null } });
  revalidatePath("/student", "layout");
  return { saved: "Profile saved." };
}
