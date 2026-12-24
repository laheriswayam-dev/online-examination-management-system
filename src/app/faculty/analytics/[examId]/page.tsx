import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { getExamAnalytics } from "@/lib/analytics-service";

export const dynamic = "force-dynamic";

export default async function ExamAnalyticsPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const { examId } = await params;

  try {
    const data = await getExamAnalytics(examId, user.id, user.role);

    return (
      <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
        <Navbar user={user} />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header */}
          <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Link
                href="/faculty/analytics"
                className="inline-flex items-center text-xs font-semibold text-[#163828] hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                Back to Examinations Analytics
              </Link>
              <div className="flex items-center space-x-3">
                <span className="font-mono text-sm font-bold bg-[#EBF3EE] text-[#163828] px-2.5 py-0.5 rounded border border-[#163828]/20">
                  {data.exam.courseCode}
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18221D]">
                  {data.exam.title}
                </h1>
              </div>
              <p className="text-xs text-[#75837B] mt-1">
                {data.exam.courseTitle} • Pass: {data.exam.passMarks} pts / Total: {data.exam.totalMarks} pts
              </p>
            </div>

            {/* Certification Status Badge */}
            <div className="flex items-center space-x-3">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                  data.exam.isResultPublished
                    ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                    : "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                }`}
              >
                {data.exam.isResultPublished ? "Official Published Metrics" : "Provisional Draft Metrics"}
              </span>

              <Link
                href={`/faculty/gradebook?examId=${data.exam.id}`}
                className="px-3.5 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors"
              >
                View in Gradebook
              </Link>
            </div>
          </div>

          {/* Key Statistical Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Total Submissions
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#18221D]">
                  {data.participationCount}
                </span>
                <span className="text-xs text-[#75837B]">
                  of {data.totalEnrolled} ({data.participationPercentage}%)
                </span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Average (Mean)
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#163828]">
                  {data.averageScore}
                </span>
                <span className="text-xs text-[#75837B]">pts</span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Median Score
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#163828]">
                  {data.medianScore}
                </span>
                <span className="text-xs text-[#75837B]">pts</span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Score Range
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-[#18221D]">
                  {data.lowestScore} - {data.highestScore}
                </span>
                <span className="text-xs text-[#75837B]">pts</span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Passing Cohort
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#1B663E]">
                  {data.passPercentage}%
                </span>
                <span className="text-xs text-[#75837B]">{data.passCount} passed</span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                Remediation / Fail
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#8C1D2F]">
                  {data.failPercentage}%
                </span>
                <span className="text-xs text-[#75837B]">{data.failCount} failed</span>
              </div>
            </div>
          </div>

          {/* Letter Grade Distribution */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Letter Grade Cohort Distribution
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {Object.entries(data.gradeDistribution).map(([grade, count]) => {
                const pct =
                  data.participationCount > 0
                    ? ((count / data.participationCount) * 100).toFixed(0)
                    : 0;

                return (
                  <div
                    key={grade}
                    className="p-3 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-center"
                  >
                    <span className="font-mono text-sm font-bold text-[#163828] block">
                      Grade {grade}
                    </span>
                    <span className="font-mono text-2xl font-bold text-[#18221D] mt-1 block">
                      {count}
                    </span>
                    <span className="text-[11px] text-[#75837B]">{pct}% of cohort</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Question-Level Item Analysis */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                  Curricular Item Discrimination & Difficulty
                </h2>
                <p className="text-xs text-[#75837B]">
                  Per-question cohort accuracy, mean awarded marks, and low-success rate anomaly detection.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FBF9F5] border-b border-[#E8E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Question Prompt</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-center">Max Pts</th>
                    <th className="py-3 px-4 text-center">Mean Score</th>
                    <th className="py-3 px-4 text-center">Success Rate</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA] text-xs">
                  {data.questionStatistics.map((q) => (
                    <tr key={q.questionId} className="hover:bg-[#FBF9F5] transition-colors">
                      <td className="py-3 px-4 text-center font-mono font-semibold text-[#75837B]">
                        Q{q.orderIndex + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#18221D] line-clamp-1 max-w-md">
                          {q.prompt}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#75837B]">
                        {q.type}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-medium text-[#18221D]">
                        {q.points}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-medium text-[#163828]">
                        {q.averageMarksAwarded}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">
                        <span className={q.isLowSuccessAlert ? "text-[#8C1D2F]" : "text-[#163828]"}>
                          {q.successRate}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {q.isLowSuccessAlert ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#8C1D2F]/10 text-[#8C1D2F] border border-[#8C1D2F]/20">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Low Success Alert
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Normal Difficulty
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  } catch (error: any) {
    notFound();
  }
}
