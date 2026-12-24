import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  BookOpen,
  CheckSquare,
  Activity,
  FileEdit,
} from "lucide-react";
import CreateExamModal from "@/components/faculty/CreateExamModal";

export const dynamic = "force-dynamic";

export default async function FacultyPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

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
        where: { isGraded: false, status: { in: ["SUBMITTED", "TIMED_OUT"] } },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Faculty Examination Studio</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Course Assessments & Invigilation
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Author question papers, configure dynamic rule constraints, evaluate candidate rubrics, and monitor live proctored sessions.
            </p>
          </div>
          <CreateExamModal />
        </div>

        {/* Exams Grid */}
        {exams.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <BookOpen className="w-12 h-12 text-[#75837B] mx-auto mb-4" />
            <h2 className="font-serif text-xl font-semibold text-[#18221D]">
              No Examinations Configured
            </h2>
            <p className="text-sm text-[#75837B] mt-1 max-w-md mx-auto mb-6">
              Create your first examination to begin authoring question papers and defining rule parameters.
            </p>
            <CreateExamModal />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => {
              const pendingEvaluationCount = exam.attempts.length;

              return (
                <div
                  key={exam.id}
                  className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    {/* Course Code & Status Badge */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                        {exam.course.code}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          exam.status === "ACTIVE"
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : exam.status === "SCHEDULED"
                            ? "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                            : "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                        }`}
                      >
                        {exam.status}
                      </span>
                    </div>

                    <h2 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-2 mb-1">
                      {exam.title}
                    </h2>
                    <p className="text-xs text-[#75837B] mb-4">
                      {exam.course.title}
                    </p>

                    {/* Metadata tags */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-[#48544E] bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] mb-4">
                      <div>
                        <span className="text-[#75837B] block text-[11px]">Duration</span>
                        <span className="font-mono font-medium">{exam.durationMinutes} mins</span>
                      </div>
                      <div>
                        <span className="text-[#75837B] block text-[11px]">Questions</span>
                        <span className="font-mono font-medium">{exam._count.questions} questions</span>
                      </div>
                      <div>
                        <span className="text-[#75837B] block text-[11px]">Total Points</span>
                        <span className="font-mono font-medium">{exam.totalMarks} pts</span>
                      </div>
                      <div>
                        <span className="text-[#75837B] block text-[11px]">Submissions</span>
                        <span className="font-mono font-medium">{exam._count.attempts} attempts</span>
                      </div>
                    </div>

                    {pendingEvaluationCount > 0 && (
                      <div className="mb-4 p-2.5 rounded bg-[#B45309]/10 border border-[#B45309]/30 text-[#B45309] text-xs font-medium flex items-center justify-between">
                        <span>Awaiting Evaluation:</span>
                        <span className="font-mono font-bold">{pendingEvaluationCount} essays</span>
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-[#E8E3DA] flex flex-col space-y-2">
                    <Link
                      href={`/faculty/exams/${exam.id}`}
                      className="w-full py-2 px-3 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors shadow-sm"
                    >
                      <FileEdit className="w-3.5 h-3.5 mr-1.5" />
                      Question Studio & Rule Engine
                    </Link>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/faculty/exams/${exam.id}/proctor`}
                        className="py-1.5 px-2 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#EFE9DE] text-[#18221D] text-xs font-medium flex items-center justify-center transition-colors"
                      >
                        <Activity className="w-3.5 h-3.5 mr-1 text-[#163828]" />
                        Proctor Console
                      </Link>

                      <Link
                        href={`/faculty/exams/${exam.id}/evaluate`}
                        className="py-1.5 px-2 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#EFE9DE] text-[#18221D] text-xs font-medium flex items-center justify-center transition-colors"
                      >
                        <CheckSquare className="w-3.5 h-3.5 mr-1 text-[#1B663E]" />
                        Evaluation Desk
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
