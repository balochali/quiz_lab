"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Layers3 } from "lucide-react";
import { averageScore } from "@/lib/score-adjustments";
import { subjectStyle } from "@/lib/subject-style";
import { ScoreRing } from "./score-ring";

type Attempt = { id: string; title: string; course: string; detail: string; finished: boolean; pendingLabel: string; score: number | null; total: number };
export function StudentSubjects({ attempts }: { attempts: Attempt[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const subjects = [...new Set(attempts.map(attempt => attempt.course))];
  return <>
    {subjects.length > 1 && <div className="page-tabs" role="group" aria-label="Show a subject">
      <button type="button" aria-pressed={selected === null} onClick={() => setSelected(null)}><Layers3 size={17} />All subjects</button>
      {subjects.map(course => { const { Icon } = subjectStyle(course); return <button type="button" key={course} aria-pressed={selected === course} onClick={() => setSelected(course)}><Icon size={17} />{course}</button>; })}
    </div>}
    {subjects.filter(course => selected === null || course === selected).map(course => {
      const { Icon, theme } = subjectStyle(course);
      const items = attempts.filter(attempt => attempt.course === course);
      return <section className={"student-subject subject-" + theme} key={course}>
        <header><span className="student-subject-icon"><Icon size={26} /></span><div><h2>{course}</h2><p>{items.length} {items.length === 1 ? "attempt" : "attempts"}</p></div><ScoreRing percent={averageScore(items)} label={course + " average"} /></header>
        <ul>{items.map(item => <li key={item.id}>
          <div><strong>{item.title}</strong><small>{item.detail}</small></div>
          <div className="student-score"><span>{item.score !== null ? item.score + " / " + item.total : item.pendingLabel}</span>
            {item.score !== null && item.total > 0 && <i aria-hidden="true" style={{ "--score": Math.min(100, item.score * 100 / item.total) } as CSSProperties} />}</div>
          {item.finished ? <Link className="button" href={"/student/attempts/" + item.id}>View quiz <ArrowRight size={16} /></Link> : <span />}
        </li>)}</ul>
      </section>;
    })}
  </>;
}
