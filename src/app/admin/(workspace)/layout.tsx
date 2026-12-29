import Link from "next/link";
import { LogOut } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { WorkspaceNav } from "@/components/workspace-nav";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "../actions";

export default async function Workspace({ children }: { children: React.ReactNode }) {
  const accountId = await requireAdmin();
  const account = await db.admin.findUniqueOrThrow({ where: { id: accountId }, select: { role: true, email: true } });
  const superAdmin = account.role === "SUPER_ADMIN";
  return <div className="workspace">
    <aside className="sidebar">
      <Link href={superAdmin ? "/admin/platform" : "/admin/dashboard"} className="brand"><BrandMark /> QuizLab</Link>
      <WorkspaceNav superAdmin={superAdmin} />
      <form action={signOut} className="sidebar-account"><p><strong>{superAdmin ? "Administrator" : "Lecturer"}</strong><small title={account.email}>{account.email}</small></p><button aria-label="Sign out" title="Sign out"><LogOut size={18} /></button></form>
    </aside>
    <main className="workspace-main">{children}</main>
  </div>;
}
