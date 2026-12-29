import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { StudentLoginForm } from "@/components/student-forms";
import { currentStudent } from "@/lib/student-auth";

export const metadata: Metadata = { title: "Student sign in · QuizLab" };

export default async function StudentLogin() {
  if (await currentStudent()) redirect("/student");
  return <AuthShell audience="student" mode="Student sign in" title="Your results" description="Sign in with your roll number to see your subjects, quizzes, and marks.">
    <StudentLoginForm />
    <p className="auth-switch">Teaching a class? <Link href="/admin/login">Lecturer sign in</Link></p>
  </AuthShell>;
}
