import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft, CheckSquare, Clock, ArrowRight } from "lucide-react";
import PublishResultsControl from "./PublishResultsControl";

export const dynamic = "force-dynamic";

export default async function FacultyExamEvaluateListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const { id: examId } = await params;

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      course: true,
      attempts: {
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              matriculationNumber: true,
            },
          },
        },
        orderBy: { submittedAt: "desc" },
      },
    },
  });

  if (!exam) {
    redirect("/faculty");
  }

  const eligibleAttempts = exam.attempts.filter(
    (a) =>
      a.status === "SUBMITTED" ||
      a.status === "TIMED_OUT" ||
      a.status === "TERMINATED"
  );

  const pendingCount = eligibleAttempts.filter(
    (a) => a.evaluationStatus === "PENDING_MANUAL" || !a.isGraded
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={`/faculty/exams/${examId}`}
            className="inline-flex items-center text-xs font-medium text-[#75837B] hover:text-[#18221D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Question Studio & Rules
          </Link>
          <div className="flex items-center space-x-2">
            <Link
              href={`/faculty/analytics/${examId}`}
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Exam Analytics
            </Link>
            <Link
              href={`/faculty/gradebook?examId=${examId}`}
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Course Gradebook
            </Link>
          </div>
        </div>

        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-semibold text-[#1B663E] uppercase tracking-wider mb-1">
            <CheckSquare className="w-4 h-4" />
            <span>Academic Evaluation Desk</span>
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#18221D]">
            Submissions for {exam.course.code}: {exam.title}
          </h1>
          <p className="text-xs text-[#75837B] mt-1">
            Review objective auto-scoring and grade subjective essays against established rubric criteria.
          </p>
        </div>

        {/* Result Publication Control */}
        <PublishResultsControl
          examId={exam.id}
          isResultPublished={exam.isResultPublished}
          publishedAt={exam.resultsPublishedAt}
          pendingCount={pendingCount}
          totalSubmissions={eligibleAttempts.length}
        />

        {/* Submissions List */}
        {exam.attempts.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <Clock className="w-10 h-10 text-[#75837B] mx-auto mb-3" />
            <h2 className="font-serif text-base font-semibold text-[#18221D]">
              No Submissions Yet
            </h2>
            <p className="text-xs text-[#75837B] mt-1">
              As examinees complete or timeout of the examination, their response sheets will appear here for rubric evaluation.
            </p>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F1EA] border-b border-[#E8E3DA] text-[#48544E] uppercase font-semibold text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Matriculation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Auto Score</th>
                  <th className="py-3 px-4">Manual Score</th>
                  <th className="py-3 px-4">Total Score</th>
                  <th className="py-3 px-4">Evaluation</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA]">
                {exam.attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-[#FBF9F5] transition-colors">
                    <td className="py-3.5 px-4 font-serif font-medium text-sm text-[#18221D]">
                      {attempt.student.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#75837B]">
                      {attempt.student.matriculationNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F5F1EA] text-[#48544E]">
                        {attempt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-[#18221D]">
                      {attempt.autoScore} pts
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-[#163828]">
                      {attempt.manualScore} pts
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#18221D]">
                      {attempt.totalScore} / {exam.totalMarks}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          attempt.isGraded
                            ? "bg-[#1B663E]/10 text-[#1B663E]"
                            : "bg-[#B45309]/10 text-[#B45309]"
                        }`}
                      >
                        {attempt.isGraded ? "Graded & Finalized" : "Pending Review"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/faculty/evaluate/${attempt.id}`}
                        className="inline-flex items-center text-xs font-semibold text-[#163828] hover:text-[#1E4D38]"
                      >
                        <span>{attempt.isGraded ? "Review Grades" : "Grade Submission"}</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
