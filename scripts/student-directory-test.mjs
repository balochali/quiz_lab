import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const directory = mkdtempSync(join(tmpdir(), "quizlab-directory-"));
try {
  for (const name of ["roll-number", "student-directory"]) writeFileSync(join(directory, name + ".mjs"), ts.transpileModule(readFileSync("src/lib/" + name + ".ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replaceAll('"./roll-number"', '"./roll-number.mjs"'));
  const { describeRecords, semesterLabel, count } = await import(pathToFileURL(join(directory, "student-directory.mjs")).href);
  for (const value of ["3", "3rd", "3RD SEMESTER", "3rd  Semester", "Semester 3"]) assert.equal(semesterLabel(value), "Semester 3");
  assert.equal(semesterLabel("Evening batch"), "Evening batch");
  assert.equal(count(1, "attempt"), "1 attempt"); assert.equal(count(2, "quiz", "quizzes"), "2 quizzes");
  const record = (rollNumber, name, attemptCount = 0) => ({ id: rollNumber, rollNumber, name, semester: "5", attemptCount });
  const groups = Object.fromEntries(describeRecords([
    record("CSD900001", "Sample Student", 1), record("CSD900002", "Sara", 1), record("AID900003", "Bilal Khan", 2),
    record("CSD 900001", "sample student"), record("CSD900001(AGAIN)", "SampleStudent(AGAIN)"), record("CSD9000021", "Sara"),
    record("CSD900003", "Hamza Raza"), record("CSD 012", "Sara"), record("CSD900009", "Sara"), record("CSD900010", "Bilal Khan"),
  ]).map(row => [row.rollNumber, row]));
  for (const roll of ["CSD 900001", "CSD900001(AGAIN)", "CSD9000021", "CSD900010"]) assert.equal(groups[roll].group, "repeat", roll);
  // The same digits under another programme, or only a common first name, is not enough.
  for (const roll of ["CSD900003", "CSD 012", "CSD900009"]) assert.equal(groups[roll].group, "none", roll);
  assert.equal(groups.AID900003.group, "taken");
  assert.equal(groups["CSD 900001"].checkRoll, false); assert.equal(groups["CSD9000021"].checkRoll, true);
  assert.equal(groups["CSD9000021"].sameAs.rollNumber, "CSD900002");
  console.log("Passed: semester labels, record groups, cautious repeat matching, and roll number checks.");
} finally { rmSync(directory, { recursive: true, force: true }); }
