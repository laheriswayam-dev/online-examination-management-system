"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  ArrowLeft,
  CheckCircle,
  Save,
} from "lucide-react";
import type { SessionUser } from "@/types";

export default function FacultyAttemptEvaluationPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const attemptId = resolvedParams.attemptId;

  const [attempt, setAttempt] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [evalScores, setEvalScores] = useState<Record<string, number>>({});
  const [evalFeedback, setEvalFeedback] = useState<Record<string, string>>({});
  const [overallFeedback, setOverallFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const fetchAttempt = async () => {
    try {
      const authRes = await fetch("/api/auth/me");
      if (authRes.ok) {
        const authData = await authRes.json();
        setCurrentUser(authData.user);
      }

      const res = await fetch(`/api/evaluation/${attemptId}`);
      if (!res.ok) {
        router.push("/faculty");
        return;
      }
      const data = await res.json();
      setAttempt(data.attempt);

      // Pre-fill existing evaluation scores
      const initialScores: Record<string, number> = {};
      const initialFeedback: Record<string, string> = {};

      data.attempt.questions.forEach((q: any) => {
        if (q.awardedPoints !== null) initialScores[q.id] = q.awardedPoints;
        if (q.feedbackText) initialFeedback[q.id] = q.feedbackText;
      });

      setEvalScores(initialScores);
      setEvalFeedback(initialFeedback);
      if (data.attempt.feedbackComments) {
        setOverallFeedback(data.attempt.feedbackComments);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttempt();
  }, [attemptId]);

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const questionEvaluations = attempt.questions.map((q: any) => ({
        questionId: q.id,
        awardedPoints: evalScores[q.id] ?? (q.type === "ESSAY" ? 0 : q.awardedPoints ?? 0),
        feedbackText: evalFeedback[q.id] ?? "",
      }));

      const res = await fetch(`/api/evaluation/${attemptId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          questionEvaluations,
          overallFeedback,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccessNotice(
          `Evaluation recorded and finalized (${data.attempt?.totalScore ?? calculatedTotal} / ${attempt.exam.totalMarks} pts • Ready for Official Publication).`
        );
        await fetchAttempt();
        setTimeout(() => setSuccessNotice(null), 6000);
      } else {
        setErrorNotice(data.error || "Failed to finalize evaluation.");
      }
    } catch (e: any) {
      console.error(e);
      setErrorNotice(e.message || "Network error while saving evaluation.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !attempt) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] text-sm text-[#75837B]">
        Loading Evaluation Suite…
      </div>
    );
  }

  // Calculate live preview total
  const calculatedTotal = attempt.questions.reduce((acc: number, q: any) => {
    return acc + (evalScores[q.id] ?? (q.awardedPoints ?? 0));
  }, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href={`/faculty/exams/${attempt.exam.id}/evaluate`}
            className="inline-flex items-center text-xs font-medium text-[#75837B] hover:text-[#18221D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Submissions Register
          </Link>

          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full uppercase ${
              attempt.isGraded
                ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                : "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
            }`}
          >
            {attempt.isGraded ? "Grading Completed" : "Pending Manual Evaluation"}
          </span>
        </div>

        {/* Candidate & Assessment Summary Card */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs text-[#75837B] mb-1">
              <span className="font-mono font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                {attempt.exam.course.code}
              </span>
              <span>•</span>
              <span className="font-mono">{attempt.student.matriculationNumber}</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#18221D]">
              {attempt.student.fullName} — Response Evaluation
            </h1>
            <p className="text-xs text-[#75837B] mt-0.5">
              Examination: {attempt.exam.title}
            </p>
          </div>

          <div className="flex items-center space-x-4 bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] text-xs">
            <div>
              <span className="text-[#75837B] block text-[11px]">Auto Scored</span>
              <span className="font-mono font-bold text-[#18221D]">{attempt.autoScore} pts</span>
            </div>
            <div className="border-l border-[#E8E3DA] pl-4">
              <span className="text-[#75837B] block text-[11px]">Current Score</span>
              <span className="font-mono font-bold text-[#163828] text-sm">
                {calculatedTotal} / {attempt.exam.totalMarks}
              </span>
            </div>
          </div>
        </div>

        {successNotice && (
          <div className="p-3.5 rounded-md bg-[#1B663E]/10 border border-[#1B663E]/30 text-[#1B663E] text-xs font-medium flex items-center justify-between">
            <div className="flex items-center">
              <CheckCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              <span>{successNotice}</span>
            </div>
            <Link
              href={`/faculty/exams/${attempt.exam.id}/evaluate`}
              className="text-xs font-bold underline ml-4 flex-shrink-0"
            >
              Proceed to Publish Results →
            </Link>
          </div>
        )}

        {errorNotice && (
          <div className="p-3.5 rounded-md bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs font-medium">
            {errorNotice}
          </div>
        )}

        {/* Questions & Rubrics Form */}
        <form onSubmit={handleSubmitEvaluation} className="space-y-6">
          <div className="space-y-4">
            {attempt.questions.map((q: any, idx: number) => {
              const isEssay = q.type === "ESSAY";
              const currentScore = evalScores[q.id] ?? (q.awardedPoints ?? 0);

              return (
                <div
                  key={q.id}
                  className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Left Column: Question Prompt & Student Answer */}
                  <div className="lg:col-span-8 space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 rounded bg-[#F5F1EA] text-[#18221D] font-mono text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded">
                        {q.type}
                      </span>
                      <span className="text-xs text-[#75837B] font-mono">
                        Max {q.points} Points
                      </span>
                    </div>

                    <p className="text-sm font-serif font-medium text-[#18221D] leading-relaxed">
                      {q.prompt}
                    </p>

                    {/* Student's Submitted Answer */}
                    <div className="mt-3">
                      <span className="text-[11px] font-semibold uppercase text-[#75837B] block mb-1">
                        Candidate Submission:
                      </span>
                      {q.studentAnswer ? (
                        <div
                          className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                            isEssay
                              ? "bg-[#FBF9F5] border-[#E8E3DA] text-[#18221D] font-mono whitespace-pre-wrap"
                              : "bg-[#FFFFFF] border-[#E8E3DA] text-[#18221D]"
                          }`}
                        >
                          {q.studentAnswer}
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg border border-dashed border-[#E8E3DA] bg-[#FBF9F5] text-xs text-[#75837B] italic">
                          No response provided by candidate.
                        </div>
                      )}
                    </div>

                    {/* Rubric Criteria if present */}
                    {q.rubricNotes && (
                      <div className="p-3 rounded-lg bg-[#EBF3EE]/60 border border-[#163828]/20 text-xs text-[#163828]">
                        <span className="font-semibold block mb-0.5">Faculty Grading Rubric:</span>
                        {q.rubricNotes}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Examiner Scoring & Inline Remarks */}
                  <div className="lg:col-span-4 bg-[#FBF9F5] p-4 rounded-lg border border-[#E8E3DA] flex flex-col justify-between space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                        Awarded Points (0 - {q.points})
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={q.points}
                        step="0.5"
                        required
                        value={currentScore}
                        onChange={(e) =>
                          setEvalScores({
                            ...evalScores,
                            [q.id]: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-1.5 text-sm bg-white border border-[#E8E3DA] rounded font-mono font-bold text-[#18221D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                        Examiner Annotation / Feedback
                      </label>
                      <textarea
                        rows={3}
                        value={evalFeedback[q.id] || ""}
                        onChange={(e) =>
                          setEvalFeedback({
                            ...evalFeedback,
                            [q.id]: e.target.value,
                          })
                        }
                        placeholder="Provide feedback on thesis clarity, accuracy..."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#E8E3DA] rounded"
                      />
                    </div>

                    <div className="text-[11px] text-[#75837B] pt-2 border-t border-[#E8E3DA]">
                      {isEssay
                        ? "Subjective assessment requiring faculty evaluation."
                        : `Objective question (System suggested: ${q.awardedPoints ?? 0} pts).`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Overall Remarks & Final Sign-Off */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#18221D]">
              Overall Examiner Remarks
            </h3>
            <textarea
              rows={3}
              value={overallFeedback}
              onChange={(e) => setOverallFeedback(e.target.value)}
              placeholder="Provide summative remarks for candidate's formal grade transcript..."
              className="w-full p-3 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
            />

            <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-between">
              <div>
                <span className="text-xs text-[#75837B] block">Final Awarded Total:</span>
                <span className="font-mono text-xl font-bold text-[#18221D]">
                  {calculatedTotal} / {attempt.exam.totalMarks} Points
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center px-5 py-2.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4 mr-1.5" />
                <span>{submitting ? "Signing Off Grade Sheet…" : "Finalize & Sign Off Evaluation"}</span>
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
