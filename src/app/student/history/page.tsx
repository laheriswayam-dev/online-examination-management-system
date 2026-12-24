import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  History,
  CheckCircle,
  Clock,
  Award,
  ChevronRight,
  Lock,
  PlayCircle,
  FileCheck,
} from "lucide-react";
import { resolveStudentAttemptStanding } from "@/lib/result-service";
import { getIstDateTimeParts } from "@/lib/schedule-utils";

export const dynamic = "force-dynamic";

export default async function StudentExamHistoryPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  let attempts: any[] = [];
  let loadError: string | null = null;

  try {
    attempts = await prisma.examAttempt.findMany({
      where: { studentId: user.id },
      include: {
        exam: {
          include: {
            course: { select: { code: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err: any) {
    loadError = err.message || "Unable to load examination history from database.";
  }

  const summary = attempts.reduce(
    (acc, att) => {
      const standing = resolveStudentAttemptStanding(att);
      acc.total += 1;
      if (standing.lifecycleStage === "PUBLISHED") acc.published += 1;
      else if (standing.lifecycleStage === "EVALUATED_AWAITING_PUBLICATION")
        acc.evaluatedAwaiting += 1;
      else if (
        standing.lifecycleStage === "PENDING_REVIEW" ||
        standing.lifecycleStage === "IN_GRADING"
      )
        acc.pendingEvaluation += 1;
      return acc;
    },
    { total: 0, published: 0, evaluatedAwaiting: 0, pendingEvaluation: 0 }
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <History className="w-4 h-4" />
              <span>Academic Assessment Transcript</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Candidate Examination History
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Complete chronological register of completed exam attempts, submission timestamps, evaluation states, and certified results.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/student/results"
              className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#FBF9F5] text-[#163828] border border-[#E8E3DA] rounded-md text-xs font-semibold shadow-xs transition-colors"
            >
              Certified Results
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
              Total Attempts
            </span>
            <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 font-mono tabular-nums">
              {summary.total}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Pending Review
            </span>
            <p className="text-2xl font-serif font-bold text-amber-800 mt-1 font-mono tabular-nums">
              {summary.pendingEvaluation}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
              Evaluated (Unpublished)
            </span>
            <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 font-mono tabular-nums">
              {summary.evaluatedAwaiting}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
              Officially Published
            </span>
            <p className="text-2xl font-serif font-bold text-[#163828] mt-1 font-mono tabular-nums">
              {summary.published}
            </p>
          </div>
        </div>

        {loadError && (
          <div className="p-4 rounded-xl bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs font-medium">
            {loadError}
          </div>
        )}

        {/* Attempts Table */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
          {attempts.length === 0 ? (
            <div className="py-16 text-center text-[#75837B]">
              <History className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
              <p className="text-sm font-medium text-[#18221D]">No examination attempts on record</p>
              <p className="text-xs text-[#75837B] mt-1 mb-4">
                Available examinations can be started in the Examination Hall.
              </p>
              <Link
                href="/student/exams"
                className="px-4 py-2 bg-[#163828] text-white text-xs font-semibold rounded-md inline-block"
              >
                Go to Examination Hall
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                    <th className="py-3 px-4">Course & Examination</th>
                    <th className="py-3 px-4 text-center">Attempt Status</th>
                    <th className="py-3 px-4 text-center">Submitted At</th>
                    <th className="py-3 px-4 text-center">Evaluation Standing</th>
                    <th className="py-3 px-4 text-center">Marks / Total</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA] text-xs">
                  {attempts.map((att) => {
                    const standing = resolveStudentAttemptStanding(att);
                    const submittedLabel = att.submittedAt
                      ? getIstDateTimeParts(att.submittedAt).formattedDateTime
                      : null;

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

                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                              att.status === "SUBMITTED"
                                ? "bg-[#EBF3EE] text-[#163828] border border-[#163828]/20"
                                : att.status === "IN_PROGRESS"
                                ? "bg-amber-100 text-amber-900 border border-amber-300"
                                : att.status === "TIMED_OUT"
                                ? "bg-[#F5F1EA] text-[#48544E] border border-[#E8E3DA]"
                                : "bg-[#8C1D2F]/10 text-[#8C1D2F] border border-[#8C1D2F]/20"
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono text-[#75837B]">
                          {submittedLabel ? (
                            <span>{submittedLabel}</span>
                          ) : (
                            <span className="text-amber-700 italic">In session</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex flex-col items-center">
                            {standing.lifecycleStage === "PUBLISHED" ? (
                              <span className="text-[10px] font-bold bg-[#163828] text-white px-2.5 py-0.5 rounded uppercase tracking-wider">
                                PUBLISHED
                              </span>
                            ) : standing.lifecycleStage === "EVALUATED_AWAITING_PUBLICATION" ? (
                              <span className="text-[10px] font-bold bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/25 px-2.5 py-0.5 rounded uppercase tracking-wider">
                                Evaluated — Awaiting Publication
                              </span>
                            ) : standing.lifecycleStage === "IN_GRADING" ? (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded uppercase tracking-wider">
                                Evaluation in Progress
                              </span>
                            ) : standing.lifecycleStage === "IN_PROGRESS" ? (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded uppercase tracking-wider">
                                In Session
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded uppercase border border-amber-200 tracking-wider">
                                Pending Review
                              </span>
                            )}
                            <span className="text-[10px] text-[#75837B] mt-0.5">
                              {standing.resultReleaseLabel}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                          {standing.isResultVisibleToStudent ? (
                            <div className="inline-flex items-center space-x-1.5">
                              <span>
                                {att.totalScore} / {att.exam.totalMarks} ({att.percentage}%)
                              </span>
                              {att.grade && (
                                <span className="px-1.5 py-0.2 rounded bg-[#EBF3EE] text-[#163828] border border-[#163828]/20 text-[10px]">
                                  Grade {att.grade}
                                </span>
                              )}
                            </div>
                          ) : standing.lifecycleStage === "EVALUATED_AWAITING_PUBLICATION" ? (
                            <span
                              className="inline-flex items-center text-[11px] font-sans font-medium text-[#75837B]"
                              title="Official marks are sealed until faculty publishes examination results"
                            >
                              <Lock className="w-3 h-3 mr-1 text-[#75837B]" />
                              Withheld until publication
                            </span>
                          ) : (
                            <span className="text-[#75837B] font-normal">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {standing.canLinkToScorecard ? (
                            <Link
                              href={`/student/results/${att.id}`}
                              className="px-3 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1"
                            >
                              <span>View Scorecard</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : standing.canResumeAttempt ? (
                            <Link
                              href={`/student/exam/${att.id}`}
                              className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded text-xs font-bold transition-colors inline-flex items-center space-x-1"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>Resume Sitting</span>
                            </Link>
                          ) : standing.lifecycleStage === "EVALUATED_AWAITING_PUBLICATION" ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#F5F1EA] border border-[#E8E3DA] text-[11px] font-medium text-[#48544E]">
                              <FileCheck className="w-3.5 h-3.5 mr-1.5 text-[#1B663E]" />
                              <span>Awaiting Result Publication</span>
                            </span>
                          ) : standing.lifecycleStage === "IN_GRADING" ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
                              <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-800" />
                              <span>In Grading</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#FBF9F5] border border-[#E8E3DA] text-[11px] font-medium text-[#75837B]">
                              <Clock className="w-3.5 h-3.5 mr-1.5 text-[#75837B]" />
                              <span>Awaiting Evaluation</span>
                            </span>
                          )}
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
