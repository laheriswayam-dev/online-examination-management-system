import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  Award,
  CheckCircle,
  Calendar,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  BookOpen,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentResultsDirectoryPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  // Fetch only attempts whose exam results are published!
  const publishedAttempts = await prisma.examAttempt.findMany({
    where: {
      studentId: user.id,
      status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      OR: [
        { isPublished: true },
        { resultStatus: { in: ["PUBLISHED", "REVISED"] } },
        { exam: { isResultPublished: true } },
      ],
    },
    include: {
      exam: {
        include: {
          course: { select: { code: true, title: true, credits: true } },
        },
      },
      reEvaluations: {
        select: { id: true, status: true, revisedScore: true },
      },
    },
    orderBy: { exam: { resultsPublishedAt: "desc" } },
  });

  const totalPublishedCredits = publishedAttempts.reduce(
    (acc, a) => acc + (a.totalScore >= a.exam.passMarks ? a.exam.course.credits : 0),
    0
  );

  const totalPointsObtained = publishedAttempts.reduce((acc, a) => acc + a.totalScore, 0);
  const totalMaxMarks = publishedAttempts.reduce((acc, a) => acc + a.exam.totalMarks, 0);
  const cumulativeAverage =
    totalMaxMarks > 0 ? Math.round((totalPointsObtained / totalMaxMarks) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <Award className="w-4 h-4" />
              <span>Certified Academic Results</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Certified Scorecards & Examination Results
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Officially published examination marks, certified grades, and performance breakdowns accredited by university examiners.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/student/performance"
              className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#FBF9F5] text-[#163828] border border-[#E8E3DA] rounded-md text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1.5"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Full Academic Transcript</span>
            </Link>
          </div>
        </div>

        {/* High-Level Standing Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
              Published Examinations
            </span>
            <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 font-mono">
              {publishedAttempts.length}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
              Cumulative Average
            </span>
            <p className="text-2xl font-serif font-bold text-[#163828] mt-1 font-mono">
              {cumulativeAverage}%
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
              Certified Credits Earned
            </span>
            <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 font-mono">
              {totalPublishedCredits} Credits
            </p>
          </div>
        </div>

        {/* Results Cards / Table */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
          {publishedAttempts.length === 0 ? (
            <div className="py-16 text-center text-[#75837B]">
              <Award className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
              <p className="text-sm font-medium text-[#18221D]">No published scorecards available yet</p>
              <p className="text-xs text-[#75837B] mt-1">
                Completed examinations will appear here once results are certified and published by faculty.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                    <th className="py-3 px-4">Course & Examination</th>
                    <th className="py-3 px-4 text-center">Marks Obtained</th>
                    <th className="py-3 px-4 text-center">Percentage</th>
                    <th className="py-3 px-4 text-center">Grade</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Official Scorecard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA] text-xs">
                  {publishedAttempts.map((att) => {
                    const hasReEval = att.reEvaluations.length > 0;
                    const reEvalStatus = hasReEval ? att.reEvaluations[0].status : null;

                    return (
                      <tr key={att.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20">
                              {att.exam.course.code}
                            </span>
                            <span className="font-semibold text-[#18221D]">{att.exam.title}</span>
                          </div>
                          <p className="text-[11px] text-[#75837B] mt-0.5">{att.exam.course.title}</p>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-sm text-[#18221D]">
                          {att.totalScore} / {att.exam.totalMarks}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-[#163828]">
                          {att.percentage}%
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-serif font-bold text-sm text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                            {att.grade || "PASS"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {hasReEval ? (
                            <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded uppercase">
                              Appeal {reEvalStatus}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded uppercase">
                              Certified
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/student/results/${att.id}`}
                            className="px-3.5 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1"
                          >
                            <span>Open Scorecard</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
