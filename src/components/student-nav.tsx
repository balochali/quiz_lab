"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Trophy } from "lucide-react";

export function StudentNav({ avatar }: { avatar: ReactNode }) {
  const profile = usePathname() === "/student/profile";
  return <nav className="student-nav" aria-label="Student">
    <Link href="/student" aria-current={profile ? undefined : "page"}><Trophy size={18} /> My results</Link>
    <Link href="/student/profile" aria-current={profile ? "page" : undefined}>{avatar} Profile</Link>
  </nav>;
}
