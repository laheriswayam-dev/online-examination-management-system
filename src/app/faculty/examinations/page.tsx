import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyExaminationsClient from "./FacultyExaminationsClient";

export const dynamic = "force-dynamic";

export default async function FacultyExaminationsPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  // 1. Fetch exams assigned to or created by this faculty
  const exams = await prisma.exam.findMany({
    where:
      user.role === "FACULTY"
        ? {
            OR: [
              { createdById: user.id },
              { course: { facultyAssignments: { some: { facultyId: user.id } } } },
            ],
          }
        : {},
    include: {
      course: true,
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
          totalScore: true,
          evaluationStatus: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // 2. Fetch all courses assigned to this faculty for filtering
  const courses = await prisma.course.findMany({
    where:
      user.role === "FACULTY"
        ? { facultyAssignments: { some: { facultyId: user.id } } }
        : {},
    select: { id: true, code: true, title: true },
    orderBy: { code: "asc" },
  });

  const serializedExams = exams.map((e) => {
    const totalSubmissions = e.attempts.filter(
      (a) => a.status === "SUBMITTED" || a.status === "TIMED_OUT"
    ).length;
    const pendingGrading = e.attempts.filter(
      (a) => (a.status === "SUBMITTED" || a.status === "TIMED_OUT") && !a.isGraded
    ).length;

    return {
      id: e.id,
      title: e.title,
      description: e.description,
      courseId: e.courseId,
      courseCode: e.course.code,
      courseTitle: e.course.title,
      durationMinutes: e.durationMinutes,
      startWindow: e.startWindow.toISOString(),
      endWindow: e.endWindow.toISOString(),
      totalMarks: e.totalMarks,
      passMarks: e.passMarks,
      status: e.status,
      isResultPublished: e.isResultPublished,
      questionCount: e._count.questions,
      submissionCount: totalSubmissions,
      pendingGradingCount: pendingGrading,
      createdAt: e.createdAt.toISOString(),
    };
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyExaminationsClient exams={serializedExams} courses={courses} />
      </main>
    </div>
  );
}
