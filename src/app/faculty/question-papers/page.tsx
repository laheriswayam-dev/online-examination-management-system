import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyQuestionPapersClient from "./FacultyQuestionPapersClient";

export const dynamic = "force-dynamic";

export default async function FacultyQuestionPapersPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  // 1. Fetch exams / papers authored or assigned
  const papers = await prisma.exam.findMany({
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
      course: {
        include: {
          _count: {
            select: { enrollments: { where: { status: "ENROLLED" } } },
          },
        },
      },
      createdBy: { select: { fullName: true } },
      blueprint: true,
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedPapers = papers.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    courseId: p.courseId,
    courseCode: p.course.code,
    courseTitle: p.course.title,
    department: p.course.department,
    semester: p.course.semester,
    academicYear: p.course.academicYear,
    enrolledStudentsCount: p.course._count.enrollments,
    totalQuestions: p._count.questions,
    totalAttempts: p._count.attempts,
    totalMarks: p.totalMarks,
    passMarks: p.passMarks,
    durationMinutes: p.durationMinutes,
    startWindow: p.startWindow.toISOString(),
    endWindow: p.endWindow.toISOString(),
    status: p.status,
    isResultPublished: p.isResultPublished,
    createdBy: p.createdBy.fullName,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    hasBlueprint: !!p.blueprint,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyQuestionPapersClient papers={serializedPapers} />
      </main>
    </div>
  );
}
