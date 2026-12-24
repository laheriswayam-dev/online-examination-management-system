import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import { canViewResult } from "@/lib/result-service";
import ScorecardClient from "./ScorecardClient";

export const dynamic = "force-dynamic";

export default async function StudentResultScorecardPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { attemptId } = await params;

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          matriculationNumber: true,
          department: true,
        },
      },
      exam: {
        include: {
          course: true,
          questions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    redirect("/student");
  }

  if (user.role === "STUDENT" && attempt.studentId !== user.id) {
    redirect("/student");
  }

  // Check publication gate for students
  const isViewable = canViewResult(attempt, user.role);

  if (!isViewable) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
        <Navbar user={user} />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#EBF3EE] border border-[#163828]/20 flex items-center justify-center mx-auto text-[#163828]">
            <Clock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono font-semibold text-[#163828] uppercase tracking-wider">
              Examination Under Faculty Evaluation
            </span>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Results Pending Official Publication
            </h1>
            <p className="text-sm text-[#48544E] max-w-lg mx-auto leading-relaxed">
              Your submission for <strong className="text-[#18221D]">{attempt.exam.course.code}: {attempt.exam.title}</strong> has been logged and sealed. Official scores and question-level feedback are pending final faculty grading and institutional certification.
            </p>
          </div>

          <div className="pt-4">
            <Link
              href="/student"
              className="inline-flex items-center px-4 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Return to Examination Hall
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Check if an existing re-evaluation exists
  const existingReEval = await prisma.reEvaluationRequest.findFirst({
    where: {
      attemptId,
      status: { in: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "COMPLETED"] },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ScorecardClient
          attempt={attempt}
          userRole={user.role}
          hasExistingReEvaluation={Boolean(existingReEval)}
        />
      </main>
    </div>
  );
}
