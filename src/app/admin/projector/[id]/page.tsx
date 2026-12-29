import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectorScreen } from "@/components/projector-screen";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Projector · QuizLab" };

/** Answers and options are never loaded here, so the class cannot see them. */
export default async function Projector({ params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdmin();
  const quiz = await db.quiz.findFirst({
    where: { id: (await params).id, adminId, published: true, projectorMode: true },
    select: { id: true, title: true, questions: { orderBy: { position: "asc" }, select: { id: true, text: true, type: true, marks: true, durationSeconds: true } } },
  });
  if (!quiz?.questions.length) notFound();
  return <ProjectorScreen quizId={quiz.id} title={quiz.title} questions={quiz.questions} />;
}
