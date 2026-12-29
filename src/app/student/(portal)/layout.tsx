import Link from "next/link";
import { LogOut, Zap } from "lucide-react";
import { StudentAvatar } from "@/components/student-forms";
import { requireStudent } from "@/lib/student-auth";
import { studentSignOut } from "../actions";

export default async function StudentPortal({ children }: { children: React.ReactNode }) {
  const account = await requireStudent();
  return <div className="student-portal">
    <header className="student-header">
      <Link href="/student" className="brand"><span><Zap size={20} /></span> QuizLab</Link>
      <nav className="row wrap" aria-label="Student">
        <Link href="/student">My results</Link>
        <Link href="/student/profile" className="row"><StudentAvatar photo={account.photo} name={account.name} /> Profile</Link>
        <form action={studentSignOut}><button className="quiet"><LogOut size={16} /> Sign out</button></form>
      </nav>
    </header>
    <main className="student-main">{children}</main>
  </div>;
}
