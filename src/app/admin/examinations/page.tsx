import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminExaminationsClient from "./AdminExaminationsClient";

export const dynamic = "force-dynamic";

export default async function AdminExaminationsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const exams = await prisma.exam.findMany({
    include: {
      course: true,
      createdBy: { select: { fullName: true } },
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
      attempts: {
        select: {
          id: true,
          status: true,
          isGraded: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedExams = exams.map((e) => ({
    id: e.id,
    title: e.title,
    courseCode: e.course.code,
    courseTitle: e.course.title,
    createdBy: e.createdBy.fullName,
    startWindow: e.startWindow.toISOString(),
    endWindow: e.endWindow.toISOString(),
    durationMinutes: e.durationMinutes,
    totalMarks: e.totalMarks,
    passMarks: e.passMarks,
    status: e.status,
    isResultPublished: e.isResultPublished,
    questionCount: e._count.questions,
    submissionCount: e.attempts.filter((a) => a.status === "SUBMITTED" || a.status === "TIMED_OUT").length,
    pendingGrading: e.attempts.filter((a) => (a.status === "SUBMITTED" || a.status === "TIMED_OUT") && !a.isGraded).length,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminExaminationsClient exams={serializedExams} />
      </main>
    </div>
  );
}
