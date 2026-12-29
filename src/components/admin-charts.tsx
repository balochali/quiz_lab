"use client";

import { useState } from "react";

type Bucket = { key: string; label: string; period: string; attempts: number; students: number };
const plural = (value: number, word: string) => value + " " + word + (value === 1 ? "" : "s");

export function ActivityChart({ series, lastActivity }: { series: { name: string; unit: string; buckets: Bucket[] }[]; lastActivity: string | null }) {
  // Open on the shortest period that has something to show.
  const [range, setRange] = useState(() => { const index = series.findIndex(item => item.buckets.some(bucket => bucket.attempts)); return index < 0 ? 0 : index; });
  const [selected, setSelected] = useState<string | null>(null);
  const { buckets, unit } = series[range];
  const max = Math.max(1, ...buckets.map(bucket => bucket.attempts));
  const total = buckets.reduce((sum, bucket) => sum + bucket.attempts, 0);
  const detail = buckets.find(bucket => bucket.key === selected);
  return <section className="card admin-activity">
    <div className="row between wrap"><div><h2>Quiz attempts per {unit}</h2><p className="muted">{lastActivity ? "Most recent attempt: " + lastActivity : "No attempts yet"}</p></div>
      <div className="admin-chart-controls" role="group" aria-label="Period">{series.map((item, index) => <button type="button" key={item.name} aria-pressed={index === range} onClick={() => { setRange(index); setSelected(null); }}>{item.name}</button>)}</div></div>
    {total ? <div className="admin-columns" role="group" aria-label={"Quiz attempts per " + unit}>{buckets.map((bucket, index) => <button type="button" key={bucket.key} aria-pressed={bucket.key === selected} aria-label={`${bucket.period}: ${plural(bucket.attempts, "attempt")} by ${plural(bucket.students, "student")}`} onClick={() => setSelected(bucket.key)} onMouseEnter={() => setSelected(bucket.key)} onFocus={() => setSelected(bucket.key)}>
      <span><b>{bucket.attempts || ""}</b><i style={{ height: bucket.attempts / max * 100 + "%" }} /></span><small>{buckets.length <= 7 || index % 3 === 0 ? bucket.label : ""}</small></button>)}</div>
      : <p className="admin-chart-empty">No quiz was taken in this period. Try a longer one.</p>}
    <p className="admin-chart-detail" aria-live="polite">{detail ? `${detail.period}: ${plural(detail.attempts, "attempt")} by ${plural(detail.students, "student")}` : total ? `${plural(total, "attempt")} in this period. Point at a column for details.` : ""}</p>
  </section>;
}
