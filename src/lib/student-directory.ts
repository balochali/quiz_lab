import { isStandardRollNumber } from "./roll-number";

export type DirectoryRecord = { id: string; name: string; rollNumber: string; semester: string; attemptCount: number };
export type RecordGroup = "taken" | "repeat" | "none";

export function count(value: number, one: string, many = one + "s") { return value + " " + (value === 1 ? one : many); }

/** Students type "3", "3rd" or "3RD SEMESTER" for the same semester. */
export function semesterNumber(value: string) {
  const match = /^\s*(?:semester\s*)?(\d{1,2})\s*(?:st|nd|rd|th)?\s*(?:semester)?\s*$/i.exec(value);
  return match ? String(Number(match[1])) : value.trim().replace(/\s+/g, " ");
}
export function semesterLabel(value: string) {
  const number = semesterNumber(value);
  return /^\d+$/.test(number) ? "Semester " + number : number || "No semester";
}

const letters = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}]/gu, "");
const digits = (value: string) => value.replace(/\D/g, "");

function looksLikeSamePerson(empty: DirectoryRecord, taken: DirectoryRecord) {
  const [a, b] = [letters(empty.name), letters(taken.name)];
  const [x, y] = [digits(empty.rollNumber), digits(taken.rollNumber)];
  if (!a || !b || x.length < 5 || y.length < 5) return false;
  if (x === y) return a.startsWith(b) || b.startsWith(a);
  // A full name in common, or one roll number typed with an extra digit.
  return a === b && (empty.name.trim().split(/\s+/).length > 1 || x.startsWith(y) || y.startsWith(x));
}

/** A record with no attempt is a possible repeat when a record that has one appears to be the same person. */
export function describeRecords<T extends DirectoryRecord>(records: T[]) {
  const taken = records.filter(record => record.attemptCount > 0);
  return records.map(record => {
    const match = record.attemptCount ? undefined : taken.find(other => looksLikeSamePerson(record, other));
    const group: RecordGroup = record.attemptCount ? "taken" : match ? "repeat" : "none";
    return { ...record, group, sameAs: match ? { name: match.name, rollNumber: match.rollNumber } : null, checkRoll: !isStandardRollNumber(record.rollNumber) };
  });
}
