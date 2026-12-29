import Link from "next/link";
import { LogOut } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { StudentNav } from "@/components/student-nav";
import { StudentAvatar } from "@/components/student-forms";
import { requireStudent } from "@/lib/student-auth";
import { studentSignOut } from "../actions";

export default async function StudentPortal({ children }: { children: React.ReactNode }) {
  const account = await requireStudent();
  return <div className="student-portal">
    <header className="student-header">
      <Link href="/student" className="brand"><BrandMark /> QuizLab</Link>
      <StudentNav avatar={<StudentAvatar photo={account.photo} name={account.name} />} />
      <form action={studentSignOut}><button><LogOut size={16} /> Sign out</button></form>
    </header>
    <main className="student-main">{children}</main>
  </div>;
}
