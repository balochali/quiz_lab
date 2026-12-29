import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { StudentPasswordForm } from "@/components/student-forms";
import { currentStudent } from "@/lib/student-auth";
import { studentSignOut } from "../actions";

export default async function FirstPassword() {
  const account = await currentStudent();
  if (!account) redirect("/student/login");
  if (account.passwordHash) redirect("/student/profile");
  return <AuthShell audience="student" mode={account.rollNumber} title="Choose your password" description="The first password is shared with the whole class. Set your own to keep your marks private.">
    <StudentPasswordForm first />
    <form action={studentSignOut}><button className="quiet">Not {account.name}? Sign out</button></form>
  </AuthShell>;
}
