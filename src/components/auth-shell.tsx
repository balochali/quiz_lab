import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "./brand-mark";
import { WarmUp } from "./warm-up";

export function AuthShell({ mode, title, description, audience = "lecturer", children }: { audience?: "lecturer" | "student"; mode: string; title: string; description: string; children: ReactNode }) {
  return <main className="auth-shell">
    <section className="auth-showcase" aria-label="About QuizLab">
      <Link href="/" className="brand"><BrandMark /> QuizLab</Link>
      <h1>{audience === "student" ? "See how far you have come." : "Good questions make good classes."}</h1>
      <WarmUp />
    </section>
    <section className="auth-panel">
      <p className="eyebrow">QuizLab · {mode}</p>
      <div className="auth-form-heading"><h1>{title}</h1><p>{description}</p></div>
      <div className="auth-form-content">{children}</div>
    </section>
  </main>;
}
