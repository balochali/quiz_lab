import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cookieOptions, equal, sign, verifyPassword } from "./auth";
import { normalizeRollNumber } from "./roll-number";
import { db } from "./db";

const cookieName = "student";
const maxAge = 8 * 3600;
const maxFailures = 8;
const lockMinutes = 10;

// Shared first-time password. Accounts without their own password accept only this one.
export function defaultPassword() {
  const value = process.env.STUDENT_DEFAULT_PASSWORD ?? "";
  return value.length >= 8 ? value : null;
}

export async function startStudentSession(account: { id: string; sessionVersion: number }) {
  const value = account.id + "." + account.sessionVersion + "." + (Date.now() + maxAge * 1000);
  (await cookies()).set(cookieName, value + "." + sign("student:" + value), { ...cookieOptions, path: "/", maxAge });
}
export async function endStudentSession() { (await cookies()).delete(cookieName); }

export async function currentStudent() {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw) return null;
  const [id, version, expiry, signature] = raw.split(".");
  if (!signature || !/^\w+$/.test(id) || !/^\d+$/.test(version) || !/^\d+$/.test(expiry) || Number(expiry) <= Date.now() ||
    !/^[a-f0-9]{64}$/.test(signature) || !equal(sign("student:" + id + "." + version + "." + expiry), signature)) return null;
  const account = await db.studentAccount.findUnique({ where: { id } });
  // Changing or resetting a password raises the version and signs out every other device.
  return account && account.sessionVersion === Number(version) ? account : null;
}
export async function requireStudent() {
  const account = await currentStudent();
  if (!account) redirect("/student/login");
  if (!account.passwordHash) redirect("/student/password");
  return account;
}

export async function checkStudentLogin(rollInput: string, password: string) {
  const incorrect = { error: "Roll number or password is incorrect." };
  const account = await db.studentAccount.findUnique({ where: { rollNumber: normalizeRollNumber(rollInput) } });
  if (!account) return incorrect;
  const now = new Date();
  if (account.lockedUntil && account.lockedUntil > now) return { error: "Too many attempts. Wait " + lockMinutes + " minutes and try again." };
  const initial = defaultPassword();
  if (!account.passwordHash && !initial) return { error: "Student sign in is not open yet. Ask your lecturer." };
  const valid = account.passwordHash ? verifyPassword(password, account.passwordHash) : equal(sign("initial:" + password), sign("initial:" + initial));
  if (!valid) {
    const { failedLogins } = await db.studentAccount.update({ where: { id: account.id }, data: { failedLogins: { increment: 1 } } });
    if (failedLogins >= maxFailures) await db.studentAccount.update({ where: { id: account.id }, data: { failedLogins: 0, lockedUntil: new Date(now.getTime() + lockMinutes * 60000) } });
    return incorrect;
  }
  await db.studentAccount.update({ where: { id: account.id }, data: { failedLogins: 0, lockedUntil: null } });
  return { account };
}
