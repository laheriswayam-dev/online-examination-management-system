import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyEvaluationClient from "./FacultyEvaluationClient";

export const dynamic = "force-dynamic";

export default async function FacultyEvaluationDeskPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  // 1. Fetch courses assigned to faculty
  const assignments = await prisma.facultyCourseAssignment.findMany({
    where: user.role === "FACULTY" ? { facultyId: user.id } : {},
    select: { courseId: true },
  });
  const courseIds = assignments.map((a) => a.courseId);

  // 2. Fetch all student attempts for exams in these courses
  const attempts = await prisma.examAttempt.findMany({
    where: {
      status: { in: ["SUBMITTED", "TIMED_OUT", "IN_PROGRESS"] },
      ...(courseIds.length > 0 && user.role === "FACULTY"
        ? { exam: { courseId: { in: courseIds } } }
        : {}),
    },
    include: {
      student: { select: { id: true, fullName: true, matriculationNumber: true, email: true } },
      exam: {
        include: {
          course: { select: { id: true, code: true, title: true } },
          questions: { select: { id: true, type: true, points: true } },
        },
      },
      answers: {
        include: {
          question: { select: { id: true, type: true, points: true } },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  const serializedSubmissions = attempts.map((att) => {
    const totalQuestions = att.exam.questions.length;
    const essayQuestions = att.exam.questions.filter((q) => q.type === "ESSAY");
    const essayCount = essayQuestions.length;

    // Count how many essays are graded
    const gradedEssays = att.answers.filter(
      (ans) => ans.question.type === "ESSAY" && ans.awardedPoints !== null
    ).length;
    const pendingEssays = Math.max(0, essayCount - gradedEssays);

    return {
      attemptId: att.id,
      examId: att.exam.id,
      examTitle: att.exam.title,
      courseCode: att.exam.course.code,
      courseTitle: att.exam.course.title,
      studentId: att.student.id,
      studentName: att.student.fullName,
      matriculationNumber: att.student.matriculationNumber || "N/A",
      status: att.status,
      evaluationStatus: att.evaluationStatus,
      isGraded: att.isGraded,
      isPublished: att.isPublished || att.exam.isResultPublished,
      autoScore: att.autoScore,
      manualScore: att.manualScore,
      totalScore: att.totalScore,
      maxMarks: att.exam.totalMarks,
      percentage: att.percentage,
      grade: att.grade,
      essayCount,
      pendingEssays,
      submittedAt: att.submittedAt ? att.submittedAt.toISOString() : null,
      startedAt: att.startedAt.toISOString(),
    };
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyEvaluationClient submissions={serializedSubmissions} />
      </main>
    </div>
  );
}
