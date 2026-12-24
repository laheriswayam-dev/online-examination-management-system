import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyQuestionBankClient from "./FacultyQuestionBankClient";

export const dynamic = "force-dynamic";

export default async function FacultyQuestionBankPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  // 1. Fetch courses assigned to this faculty
  const courses = await prisma.course.findMany({
    where:
      user.role === "FACULTY"
        ? { facultyAssignments: { some: { facultyId: user.id } } }
        : {},
    select: { id: true, code: true, title: true },
    orderBy: { code: "asc" },
  });

  const courseIds = courses.map((c) => c.id);

  // 2. Fetch all exams for these courses (to allow creating bank questions assigned to an exam or course)
  const exams = await prisma.exam.findMany({
    where: { courseId: { in: courseIds } },
    select: { id: true, title: true, courseId: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  // 3. Fetch all questions authored in these courses
  const questions = await prisma.question.findMany({
    where: {
      exam: { courseId: { in: courseIds } },
    },
    include: {
      exam: {
        include: {
          course: { select: { id: true, code: true, title: true } },
        },
      },
      _count: { select: { answers: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedQuestions = questions.map((q) => ({
    id: q.id,
    examId: q.examId,
    examTitle: q.exam.title,
    examStatus: q.exam.status,
    courseId: q.exam.course.id,
    courseCode: q.exam.course.code,
    courseTitle: q.exam.course.title,
    prompt: q.prompt,
    type: q.type,
    optionsJson: q.optionsJson,
    correctAnswerJson: q.correctAnswerJson,
    acceptedAnswersJson: q.acceptedAnswersJson,
    points: q.points,
    negativeMarks: q.negativeMarks,
    unit: q.unit || "Unit 1: Foundations",
    difficulty: q.difficulty,
    rubricNotes: q.rubricNotes,
    orderIndex: q.orderIndex,
    answersCount: q._count.answers,
    createdAt: q.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyQuestionBankClient
          questions={serializedQuestions}
          courses={courses}
          exams={exams}
          currentUserId={user.id}
        />
      </main>
    </div>
  );
}
