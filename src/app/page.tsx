import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { WarmUp } from "@/components/warm-up";

export default function Home() {
  return <div className="landing">
    <header><div className="brand"><BrandMark /> QuizLab</div><nav aria-label="Sign in"><Link href="/student">Student sign in</Link><Link className="button" href="/admin/dashboard">Lecturer workspace</Link></nav></header>
    <main>
      <section className="landing-hero">
        <div><h1>Quiz day, minus the paperwork.</h1>
          <p>Lecturers build a quiz and share one link. Students answer against the clock. Marks land in one place.</p>
          <div className="row wrap"><Link className="button primary" href="/admin/dashboard">Build a quiz <ArrowRight size={18} /></Link><Link className="button" href="/student"><Trophy size={18} /> See my marks</Link></div></div>
        <WarmUp />
      </section>
      <section className="landing-steps" aria-label="How QuizLab works">
        <article><h2>Build</h2><p>Mix multiple choice, short answers, code and written questions.</p></article>
        <article><h2>Share</h2><p>Send one link. Set when it opens, when it closes and how long it lasts.</p></article>
        <article><h2>Review</h2><p>See scores, the leaderboard and every answer, then release the marks.</p></article>
      </section>
      <p className="muted">Taking a quiz? Open the link your lecturer shared with you.</p>
    </main>
  </div>;
}
