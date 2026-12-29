"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, Maximize, Minus, Plus } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { CodeContent } from "./code-content";

type Question = { id: string; text: string; type: string; marks: number; durationSeconds: number | null };
const hints: Record<string, string> = { MCQ: "Choose A, B, C or D on your screen", BLANK: "Type the missing answer on your screen", THEORY: "Write your answer on your screen" };

export function ProjectorScreen({ quizId, title, questions }: { quizId: string; title: string; questions: Question[] }) {
  const [position, setPosition] = useState(0);
  const [size, setSize] = useState(3);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const question = questions[position];
  const left = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (endsAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const step = ["ArrowRight", "PageDown"].includes(event.key) ? 1 : ["ArrowLeft", "PageUp"].includes(event.key) ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      setEndsAt(null);
      setPosition(current => Math.max(0, Math.min(questions.length - 1, current + step)));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [questions.length]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [position]);
  function show(next: number) { setEndsAt(null); setPosition(next); }
  return <main className="projector">
    <header><span className="brand"><BrandMark /> {title}</span>
      <div className="row"><button type="button" aria-label="Smaller text" disabled={size <= 1.5} onClick={() => setSize(size - .5)}><Minus size={18} /></button><button type="button" aria-label="Larger text" disabled={size >= 6} onClick={() => setSize(size + .5)}><Plus size={18} /></button>
        <button type="button" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}><Maximize size={18} /> Fullscreen</button>
        <Link className="button" href={"/admin/quizzes/" + quizId + "/leaderboard"}>Close</Link></div></header>
    <section aria-live="polite"><p className="projector-number">Question {position + 1}<small> of {questions.length} · {question.marks} {question.marks === 1 ? "mark" : "marks"}</small></p>
      <h1 style={{ fontSize: size + "rem" }}><CodeContent text={question.text} /></h1></section>
    <footer><button type="button" disabled={position === 0} onClick={() => show(position - 1)}><ArrowLeft size={20} /> Previous</button>
      <p>{hints[question.type]}</p>
      {question.durationSeconds && (left === null ? <button type="button" onClick={() => { const start = Date.now(); setNow(start); setEndsAt(start + question.durationSeconds! * 1000); }}><Clock size={20} /> Start {question.durationSeconds}s timer</button>
        : <strong className={"timer" + (left <= 5 ? " urgent" : "")} role="timer"><Clock size={20} />{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</strong>)}
      <button type="button" className="primary" disabled={position + 1 === questions.length} onClick={() => show(position + 1)}>Next <ArrowRight size={20} /></button></footer>
  </main>;
}
