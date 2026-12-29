import Link from "next/link";
import { ChartNoAxesColumn, ListChecks, Trophy } from "lucide-react";

export function QuizTabs({ id, active }: { id: string; active: "questions" | "leaderboard" | "results" }) {
  const tabs = [
    { key: "questions", label: "Questions", href: "/admin/quizzes/" + id + "/edit", Icon: ListChecks },
    { key: "leaderboard", label: "Link & leaderboard", href: "/admin/quizzes/" + id + "/leaderboard", Icon: Trophy },
    { key: "results", label: "Student results", href: "/admin/results?quiz=" + id, Icon: ChartNoAxesColumn },
  ];
  return <nav className="page-tabs" aria-label="This quiz">{tabs.map(({ key, label, href, Icon }) =>
    <Link key={key} href={href} aria-current={active === key ? "page" : undefined}><Icon size={17} />{label}</Link>)}</nav>;
}
