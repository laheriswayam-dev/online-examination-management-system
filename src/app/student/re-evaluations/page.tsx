import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentReEvaluationsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const requests = await prisma.reEvaluationRequest.findMany({
    where: { studentId: user.id },
    include: {
      exam: {
        include: { course: true },
      },
      attempt: true,
      reviewer: {
        select: { fullName: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <RotateCcw className="w-4 h-4" />
              <span>Grievance & Re-Evaluation Portal</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              My Re-Evaluation Petitions
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Track the progress of your formal examination mark appeals and review examiner determination justifications.
            </p>
          </div>

          <Link
            href="/student/performance"
            className="px-3.5 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
          >
            Return to Transcript
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <RotateCcw className="w-12 h-12 text-[#75837B] mx-auto mb-4" />
            <h2 className="font-serif text-xl font-semibold text-[#18221D]">
              No Active Re-Evaluation Petitions
            </h2>
            <p className="text-sm text-[#75837B] mt-1 max-w-md mx-auto mb-6">
              You have not submitted any examination re-evaluations. Petitions can be lodged from the certified examination scorecard.
            </p>
            <Link
              href="/student/performance"
              className="inline-flex items-center px-4 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors shadow-sm"
            >
              Browse Certified Transcripts
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <div
                key={r.id}
                className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E3DA] pb-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                        {r.exam.course.code}
                      </span>
                      <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                        {r.exam.title}
                      </h3>
                    </div>
                    <span className="text-xs text-[#75837B]">
                      Lodged on {new Date(r.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider self-start sm:self-auto ${
                      r.status === "APPROVED"
                        ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                        : r.status === "REJECTED"
                        ? "bg-[#8C1D2F]/10 text-[#8C1D2F] border border-[#8C1D2F]/20"
                        : "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                    }`}
                  >
                    {r.status === "APPROVED" ? (
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                    ) : r.status === "REJECTED" ? (
                      <XCircle className="w-3 h-3 mr-1" />
                    ) : (
                      <Clock className="w-3 h-3 mr-1" />
                    )}
                    {r.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] space-y-1">
                    <span className="font-semibold text-[#18221D] block">
                      Petition Category: {r.reason}
                    </span>
                    <p className="text-[#48544E] italic">"{r.explanation}"</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[#75837B]">Original Marks:</span>
                      <span className="font-mono font-medium text-[#18221D]">{r.originalScore} pts</span>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E8E3DA] pt-1">
                      <span className="text-[#75837B]">Revised Outcome:</span>
                      <span className="font-mono font-bold text-[#163828]">
                        {r.revisedScore !== null && r.revisedScore !== undefined
                          ? `${r.revisedScore} pts (${(r.markDifference || 0) > 0 ? "+" : ""}${r.markDifference})`
                          : "Pending Determination"}
                      </span>
                    </div>

                    {r.reviewerRemarks && (
                      <div className="border-t border-[#E8E3DA] pt-1.5 text-[#163828]">
                        <span className="font-semibold block text-[11px]">Examiner Remarks:</span>
                        <p className="italic text-[11px] text-[#48544E]">{r.reviewerRemarks}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Link
                    href={`/student/results/${r.attemptId}`}
                    className="inline-flex items-center text-xs text-[#163828] hover:underline font-medium"
                  >
                    View Updated Certified Scorecard
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
