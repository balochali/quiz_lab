import Link from "next/link";
import { BarChart3, BookOpen, Plus, Radio } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { CopyLink } from "@/components/copy-link";
import { quizLinkClosed, upcomingOpening } from "@/lib/quiz-schedule";
import { QuizList } from "@/components/quiz-list";

export default async function Dashboard() {
  const adminId = await requireAdmin();
  const [total, published, attempts, recent] = await Promise.all([
    db.quiz.count({ where: { adminId } }),
    db.quiz.count({ where: { adminId, published: true } }),
    db.quizAttempt.count({ where: { quiz: { adminId } } }),
    db.quiz.findMany({ where: { adminId }, orderBy: { createdAt: "desc" }, take: 5,
      include: { _count: { select: { questions: true, attempts: true } } } }),
  ]);
  const metrics = [
    { Icon: BookOpen, value: total, label: "Total quizzes", href: "/admin/quizzes" },
    { Icon: Radio, value: published, label: "Published quizzes", href: "/admin/quizzes" },
    { Icon: BarChart3, value: attempts, label: "Student attempts", href: "/admin/results" },
  ];
  const live = recent.find(quiz => quiz.published && !quizLinkClosed(quiz));
  return <>
    <section className="hero">
      <div className="hero-copy"><h1>What are we quizzing today?</h1>
        <p>Build a quiz, share one link with your class, and watch the results arrive.</p>
        <Link className="button hero-action" href="/admin/quizzes/create"><Plus size={19} /> Create a quiz</Link></div>
      {live && <article className="quiz-ticket"><p>{upcomingOpening(live.opensAt) ? "Opening soon" : "Open now"}</p><h2>{live.title}</h2><span>{live.course} · {live._count.attempts} attempts so far</span><CopyLink code={live.code} /></article>}
    </section>
    <section className="metrics">
      {metrics.map(({ Icon, value, label, href }) => (
        <Link className="metric" key={label} href={href}><Icon size={24} /><strong>{value}</strong><span>{label}</span></Link>
      ))}
    </section>
    <div className="row between"><h2>Recent quizzes</h2><Link href="/admin/quizzes">View all</Link></div>
    <QuizList quizzes={recent} />
  </>;
}

