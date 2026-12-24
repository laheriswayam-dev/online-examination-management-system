"use client";

import { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";

interface ScorecardClientProps {
  attempt: any;
  userRole: string;
  hasExistingReEvaluation: boolean;
}

export default function ScorecardClient({
  attempt,
  userRole,
  hasExistingReEvaluation,
}: ScorecardClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reason, setReason] = useState("CALCULATION_DISCREPANCY");
  const [explanation, setExplanation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reEvalSuccess, setReEvalSuccess] = useState(hasExistingReEvaluation);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPassed = attempt.totalScore >= attempt.exam.passMarks;
  const percentage =
    attempt.exam.totalMarks > 0
      ? ((attempt.totalScore / attempt.exam.totalMarks) * 100).toFixed(1)
      : "0";

  const answerMap = new Map(attempt.answers.map((a: any) => [a.questionId, a]));

  const handlePrint = () => {
    window.print();
  };

  const handleSubmitReEval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanation.trim()) {
      setErrorMessage("Please provide a detailed explanation of your academic grievance.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/re-evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          reason,
          explanation,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit re-evaluation request.");
      }

      setReEvalSuccess(true);
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar (Hidden on print) */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={userRole === "STUDENT" ? "/student/performance" : `/faculty/exams/${attempt.exam.id}/evaluate`}
          className="inline-flex items-center text-xs font-medium text-[#75837B] hover:text-[#18221D] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          <span>Return to Performance Transcript</span>
        </Link>

        <div className="flex items-center space-x-3">
          {userRole === "STUDENT" && attempt.isPublished && (
            <button
              onClick={() => setIsModalOpen(true)}
              disabled={reEvalSuccess}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                reEvalSuccess
                  ? "bg-[#EBF3EE] text-[#163828] border-[#163828]/20 cursor-default"
                  : "bg-[#FFFFFF] text-[#18221D] border-[#E8E3DA] hover:bg-[#F5F1EA]"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {reEvalSuccess ? "Re-Evaluation Lodged" : "Request Re-Evaluation"}
            </button>
          )}

          <button
            onClick={handlePrint}
            className="inline-flex items-center px-3.5 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Certified Scorecard
          </button>
        </div>
      </div>

      {/* Official Transcript Paper */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8 sm:p-12 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Header */}
        <div className="text-center border-b border-[#E8E3DA] pb-8">
          <div className="w-14 h-14 rounded-xl bg-[#163828] flex items-center justify-center text-[#FBF9F5] mx-auto mb-3 shadow-sm print:shadow-none">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18221D] tracking-tight">
            MERIDIAN UNIVERSITY
          </h1>
          <p className="text-xs font-mono text-[#75837B] uppercase tracking-widest mt-1">
            Official Examination Result & Assessment Transcript
          </p>
        </div>

        {/* Student & Course Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-xs">
          <div>
            <span className="text-[#75837B] block text-[11px] uppercase">Candidate Name</span>
            <span className="font-serif font-bold text-sm text-[#18221D]">
              {attempt.student.fullName}
            </span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px] uppercase">Matriculation ID</span>
            <span className="font-mono font-medium text-[#18221D]">
              {attempt.student.matriculationNumber}
            </span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px] uppercase">Course Code</span>
            <span className="font-mono font-bold text-[#163828]">
              {attempt.exam.course.code}
            </span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px] uppercase">Certified Date</span>
            <span className="font-mono text-[#75837B] tabular-nums">
              {attempt.publishedAt
                ? new Date(attempt.publishedAt).toLocaleDateString()
                : attempt.submittedAt
                ? new Date(attempt.submittedAt).toLocaleDateString()
                : "Official"}
            </span>
          </div>
        </div>

        {/* Assessment Outcome Hero Box */}
        <div className="p-6 rounded-xl border border-[#E8E3DA] bg-[#FBF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold text-[#75837B] uppercase tracking-wider block mb-1">
              Final Assessment Outcome
            </span>
            <div className="flex items-center space-x-3">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isPassed
                    ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/30"
                    : "bg-[#8C1D2F]/10 text-[#8C1D2F] border border-[#8C1D2F]/30"
                }`}
              >
                {isPassed ? (
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 mr-1.5" />
                )}
                {isPassed ? "PASS / ACCREDITED" : "BELOW PASSING THRESHOLD"}
              </span>

              <span className="text-xs text-[#75837B]">
                Passing Threshold: {attempt.exam.passMarks} Points
              </span>
            </div>
          </div>

          <div className="flex items-baseline space-x-6 sm:text-right">
            <div>
              <span className="text-[11px] text-[#75837B] block uppercase">Grade</span>
              <span className="font-mono text-3xl font-bold text-[#163828]">
                {attempt.grade || (isPassed ? "B" : "F")}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#75837B] block uppercase">Total Obtained</span>
              <span className="font-mono text-3xl font-bold text-[#18221D] tabular-nums">
                {attempt.totalScore}
              </span>
              <span className="font-mono text-sm text-[#75837B]"> / {attempt.exam.totalMarks}</span>
            </div>
            <div className="border-l border-[#E8E3DA] pl-6">
              <span className="text-[11px] text-[#75837B] block uppercase">Percentage</span>
              <span className="font-mono text-2xl font-semibold text-[#163828] tabular-nums">
                {percentage}%
              </span>
            </div>
          </div>
        </div>

        {/* Summative Examiner Annotation */}
        {attempt.feedbackComments && (
          <div className="p-5 rounded-lg bg-[#EBF3EE]/60 border border-[#163828]/20 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#163828] block">
              Official Examiner Annotation:
            </span>
            <p className="text-sm font-serif italic text-[#18221D] leading-relaxed">
              "{attempt.feedbackComments}"
            </p>
          </div>
        )}

        {/* Itemized Question Breakdown */}
        <div className="space-y-4 pt-4 border-t border-[#E8E3DA]">
          <h3 className="font-serif text-lg font-semibold text-[#18221D]">
            Itemized Question Breakdown
          </h3>

          <div className="space-y-4">
            {attempt.exam.questions.map((q: any, idx: number) => {
              const ans = answerMap.get(q.id) as any;
              const awarded = ans?.awardedPoints ?? 0;
              const isFullMarks = awarded === q.points;

              return (
                <div
                  key={q.id}
                  className="p-5 rounded-lg border border-[#E8E3DA] bg-[#FFFFFF] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 rounded bg-[#F5F1EA] text-[#18221D] font-mono text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold uppercase text-[#75837B] bg-[#F5F1EA] px-2 py-0.5 rounded">
                        {q.type}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold ${
                        isFullMarks ? "text-[#1B663E]" : awarded > 0 ? "text-[#B45309]" : "text-[#8C1D2F]"
                      }`}
                    >
                      {awarded} / {q.points} Points
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#18221D] leading-relaxed">
                    {q.prompt}
                  </p>

                  <div className="bg-[#FBF9F5] p-3 rounded border border-[#E8E3DA] text-xs">
                    <span className="text-[11px] text-[#75837B] block mb-1 uppercase font-semibold">
                      Submitted Answer:
                    </span>
                    <p className="font-mono text-[#18221D]">
                      {ans?.responseValue || "(Unanswered)"}
                    </p>

                    {ans?.feedbackText && (
                      <div className="mt-2 pt-2 border-t border-[#E8E3DA] text-[11px] text-[#163828] italic">
                        Examiner Rubric Feedback: {ans.feedbackText}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal: Request Re-Evaluation */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#163828] uppercase font-bold tracking-wider">
                  Formal Examination Grievance
                </span>
                <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                  Lodge Academic Re-Evaluation Request
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-[#75837B] hover:text-[#18221D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#48544E]">
              Under institutional examination regulations, you may lodge a formal appeal if you identify calculation errors or rubric discrepancies. Your assigned course faculty will re-evaluate your responses.
            </p>

            {errorMessage && (
              <div className="p-2.5 bg-[#8C1D2F]/10 border border-[#8C1D2F]/20 text-[#8C1D2F] rounded text-xs">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmitReEval} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#18221D] mb-1">
                  Grievance Category:
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
                >
                  <option value="CALCULATION_DISCREPANCY">Summation / Calculation Discrepancy</option>
                  <option value="RUBRIC_OMISSION">Rubric Evaluation Disagreement</option>
                  <option value="UNMARKED_SUBMISSION">Answer Portions Omitted During Grading</option>
                  <option value="OTHER">Other Academic Review Justification</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#18221D] mb-1">
                  Detailed Explanation & Justification:
                </label>
                <textarea
                  rows={4}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Detail the specific questions, points, or rubric elements you are petitioning for review..."
                  required
                  className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:outline-none focus:ring-1 focus:ring-[#163828]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E3DA]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-[#E8E3DA] text-[#75837B] hover:bg-[#F5F1EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white font-medium shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Lodging Appeal..." : "Submit Grievance to Faculty"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
