import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
const directory = mkdtempSync(resolve("scripts/.monitoring-test-"));
try {
  writeFileSync(join(directory, "monitoring.mjs"), ts.transpileModule(readFileSync("src/lib/monitoring.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
  const { monitoringTimeline, monitoringExits, formatKarachiDateTime, monitoringContext, durationLabel } = await import(pathToFileURL(join(directory, "monitoring.mjs")));
  const base = Date.parse("2026-11-19T23:30:00Z");
  const context = JSON.stringify({ version: 1, visibility: "visible", hasFocus: false, fullscreen: true, questionNumber: 2 });
  const event = (id, type, seconds, details = context) => ({ id, type, createdAt: new Date(base + seconds * 1000), details });
  const rows = monitoringTimeline([event("back", "FOCUS", 8), event("lost", "BLUR", 0), event("hidden", "TAB_SWITCH", 1), event("visible", "VISIBLE", 6), event("old", "BLUR", -10, null), event("again", "BLUR", 2)]);
  assert.equal(rows.find(row => row.id === "lost").durationMs, 8000);
  assert.equal(rows.find(row => row.id === "back").durationMs, 8000);
  assert.equal(rows.find(row => row.id === "hidden").durationMs, 5000);
  assert.equal(rows.find(row => row.id === "old").durationMs, null);
  assert.equal(rows.find(row => row.id === "again").durationMs, null);
  const at = (id, type, seconds, awayMs) => event(id, type, seconds, JSON.stringify({ version: 1, questionNumber: 2, ...(awayMs === undefined ? {} : { awayMs }) }));
  const exits = monitoringExits([at("a", "FULLSCREEN_EXIT", 0), at("b", "BLUR", 1), at("c", "TAB_SWITCH", 1), at("d", "VISIBLE", 3), at("e", "FOCUS", 3), at("f", "FULLSCREEN_RESTORED", 4), at("g", "BLUR", 20), at("h", "FOCUS", 27, 5200), at("i", "TAB_SWITCH", 40), event("j", "BLUR", 50, null)]);
  assert.deepEqual(exits.map(exit => [exit.id, exit.durationMs, exit.label]), [["a", 4000, "Left fullscreen + Changed tab or minimised the browser"], ["g", 5200, "Used another window, app or dialog"], ["i", null, "Changed tab or minimised the browser"]]);
  const seen = (id, type, seconds, visibility, awayMs) => event(id, type, seconds, JSON.stringify({ version: 1, visibility, ...(awayMs === undefined ? {} : { awayMs }) }));
  const reloaded = monitoringExits([seen("r1", "TAB_SWITCH", 0, "hidden"), seen("r2", "BLUR", 55, "visible"), seen("r3", "FOCUS", 61, "visible", 6000), seen("r4", "BLUR", 70, "visible"), seen("r5", "BLUR", 90, "visible"), seen("r6", "FOCUS", 93, "visible", 3000)]);
  assert.deepEqual(reloaded.map(exit => [exit.id, exit.durationMs, !!exit.returnMissed]), [["r1", null, true], ["r2", 6000, false], ["r4", null, true], ["r5", 3000, false]], "a reload must not hide later exits");
  assert.equal(monitoringTimeline([at("g", "BLUR", 20), at("h", "FOCUS", 27, 5200)])[0].durationMs, 5200, "device-measured time wins over network delay");
  assert.equal(monitoringContext("not json"), null);
  const date = formatKarachiDateTime(new Date(base));
  assert.ok(date.includes("20 Nov 2026")); assert.ok(date.includes("04:30:00 am")); assert.ok(date.endsWith("PKT"));
  assert.equal(durationLabel(8000), "8 seconds");
  console.log("Passed: chronological timeline, focus/visibility pairing, no fabricated legacy intervals, duplicate-loss handling, malformed metadata, and Karachi date rollover.");
} finally {
  if (!directory.startsWith(resolve("scripts") + sep)) throw new Error("Unexpected test directory");
  rmSync(directory, { recursive: true, force: true });
}
