"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, ListChecks, ChartNoAxesColumn, ClipboardList, GraduationCap, Plus, UsersRound } from "lucide-react";

const teaching = [
  { title: "Home", links: [{ href: "/admin/dashboard", label: "Overview", Icon: LayoutDashboard }] },
  { title: "Prepare", links: [
    { href: "/admin/subjects", label: "Subjects", Icon: BookOpen },
    { href: "/admin/quizzes", label: "Quizzes", Icon: ListChecks },
  ] },
  { title: "Review", links: [{ href: "/admin/results", label: "Results", Icon: ChartNoAxesColumn }] },
];
const campus = [
  { title: "Home", links: [{ href: "/admin/platform", label: "Overview", Icon: LayoutDashboard }] },
  { title: "People", links: [
    { href: "/admin/platform/lecturers", label: "Lecturers", Icon: GraduationCap },
    { href: "/admin/platform/students", label: "Students", Icon: UsersRound },
  ] },
  { title: "Assessment", links: [
    { href: "/admin/platform/quizzes", label: "All quizzes", Icon: ListChecks },
    { href: "/admin/platform/attempts", label: "All attempts", Icon: ClipboardList },
  ] },
];

export function WorkspaceNav({ superAdmin = false }: { superAdmin?: boolean }) {
  const pathname = usePathname();
  const onCampus = superAdmin && pathname.startsWith("/admin/platform");
  return <>
    {superAdmin && <nav className="workspace-switch" aria-label="Workspace">
      <Link href="/admin/platform" aria-current={onCampus ? "true" : undefined}>Campus</Link>
      <Link href="/admin/dashboard" aria-current={onCampus ? undefined : "true"}>Teaching</Link>
    </nav>}
    {!onCampus && <Link href="/admin/quizzes/create" className="button sidebar-create" aria-current={pathname === "/admin/quizzes/create" ? "page" : undefined}><Plus size={18} /> <span>New quiz</span></Link>}
    <nav className="sidebar-nav" aria-label={onCampus ? "Campus" : "Teaching"}>{(onCampus ? campus : teaching).map(group => <div key={group.title} role="group" aria-label={group.title}>
      <p aria-hidden="true">{group.title}</p>
      {group.links.map(({ href, label, Icon }) => {
        const active = pathname === href || (href !== "/admin/platform" && pathname !== "/admin/quizzes/create" && pathname.startsWith(href + "/"))
          || (href === "/admin/platform/lecturers" && pathname === "/admin/platform/users");
        return <Link href={href} key={href} aria-current={active ? "page" : undefined}><Icon size={20} /><span>{label}</span></Link>;
      })}
    </div>)}</nav>
  </>;
}
