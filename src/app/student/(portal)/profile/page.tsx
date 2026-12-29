import type { Metadata } from "next";
import { StudentPasswordForm, StudentProfileForm } from "@/components/student-forms";
import { requireStudent } from "@/lib/student-auth";

export const metadata: Metadata = { title: "Profile · QuizLab" };

export default async function StudentProfile() {
  const account = await requireStudent();
  return <>
    <header><p className="eyebrow">{account.rollNumber}</p><h1>Profile</h1></header>
    <div className="student-profile-grid">
      <section className="card stack"><h2>Your details</h2><StudentProfileForm name={account.name} photo={account.photo} rollNumber={account.rollNumber} /></section>
      <section className="card stack"><h2>Password</h2><StudentPasswordForm /></section>
    </div>
  </>;
}
