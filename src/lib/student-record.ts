import type { Prisma } from "@prisma/client";
import { normalizeRollNumber, rollNumberPattern } from "./roll-number";

// Finds or creates the student record, linked to its sign-in account when the roll number is valid.
export async function studentRecord(tx: Prisma.TransactionClient, input: { name: string; rollNumber: string; semester: string }) {
  const rollNumber = normalizeRollNumber(input.rollNumber);
  const account = rollNumberPattern.test(rollNumber)
    ? await tx.studentAccount.upsert({ where: { rollNumber }, update: {}, create: { rollNumber, name: input.name } }) : null;
  return tx.student.upsert({
    where: { rollNumber }, update: account ? { accountId: account.id } : {},
    create: { ...input, rollNumber, accountId: account?.id },
  });
}
