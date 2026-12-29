"use client";

import { useState } from "react";
import { ArrowRight, Check, Flame, X } from "lucide-react";
import { Confetti } from "./confetti";

const questions = [
  { text: "Which data structure serves whoever arrived first?", options: ["Stack", "Queue", "Tree", "Graph"], correct: 1, note: "First in, first out. Just like the canteen line." },
  { text: "How many bits make one byte?", options: ["4", "16", "8", "2"], correct: 2, note: "Eight bits, so 256 possible values." },
  { text: "Which one decides what runs on the CPU next?", options: ["Compiler", "Browser", "Router", "Scheduler"], correct: 3, note: "The operating system's scheduler picks the next process." },
  { text: "Which OSI layer does an IP address belong to?", options: ["Network", "Physical", "Session", "Transport"], correct: 0, note: "Layer 3, where routers do their work." },
];

export function WarmUp() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const question = questions[index];
  const right = picked === question.correct;
  function pick(option: number) {
    if (picked !== null) return;
    setPicked(option);
    setStreak(option === question.correct ? streak + 1 : 0);
  }
  return <section className="warm-up" aria-label="Warm-up question">
    <div className="warm-up-top"><span>Warm-up {index + 1} of {questions.length}</span><span className="warm-up-streak"><Flame size={16} /> Streak {streak}</span></div>
    <h2 key={index}>{question.text}</h2>
    <div className="warm-up-options">{question.options.map((option, position) => <button type="button" key={option} aria-disabled={picked !== null}
      className={"answer-tile answer-tile-" + position + (picked === null ? "" : position === question.correct ? " answer-right" : position === picked ? " answer-wrong" : " answer-faded")}
      onClick={() => pick(position)}><b>{"ABCD"[position]}</b><span>{option}</span>
      {picked !== null && position === question.correct && <Check size={20} />}{picked === position && !right && <X size={20} />}
    </button>)}</div>
    {right && <Confetti />}
    <div className="warm-up-foot"><p role="status">{picked === null ? "Pick an answer. Nobody is grading this one." : (right ? "Correct! " : "Not this time. ") + question.note}</p>
      {picked !== null && <button type="button" onClick={() => { setPicked(null); setIndex((index + 1) % questions.length); }}>Next <ArrowRight size={16} /></button>}</div>
  </section>;
}
