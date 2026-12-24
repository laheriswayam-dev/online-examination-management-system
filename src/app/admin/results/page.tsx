import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminResultsClient from "./AdminResultsClient";

export const dynamic = "force-dynamic";

export default async function AdminResultsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const exams = await prisma.exam.findMany({
    include: {
      course: true,
      resultsPublishedBy: { select: { fullName: true } },
      attempts: {
        where: { status: { in: ["SUBMITTED", "TIMED_OUT"] } },
        select: {
          id: true,
          totalScore: true,
          percentage: true,
          grade: true,
          isGraded: true,
          isPublished: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedExams = exams.map((e) => {
    const attempts = e.attempts;
    const submittedCount = attempts.length;
    const passMarks = e.passMarks;
    const passCount = attempts.filter((a) => a.totalScore >= passMarks).length;
    const failCount = submittedCount - passCount;
    const totalScoreSum = attempts.reduce((acc, a) => acc + a.totalScore, 0);
    const averageScore = submittedCount > 0 ? Math.round((totalScoreSum / submittedCount) * 10) / 10 : 0;
    const highestScore = attempts.length > 0 ? Math.max(...attempts.map((a) => a.totalScore)) : 0;

    return {
      id: e.id,
      title: e.title,
      courseCode: e.course.code,
      courseTitle: e.course.title,
      totalMarks: e.totalMarks,
      passMarks: e.passMarks,
      isResultPublished: e.isResultPublished,
      resultsPublishedAt: e.resultsPublishedAt ? e.resultsPublishedAt.toISOString() : null,
      publishedByName: e.resultsPublishedBy ? e.resultsPublishedBy.fullName : "Institutional Registrar",
      submittedCount,
      passCount,
      failCount,
      averageScore,
      highestScore,
      status: e.status,
    };
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminResultsClient exams={serializedExams} />
      </main>
    </div>
  );
}
