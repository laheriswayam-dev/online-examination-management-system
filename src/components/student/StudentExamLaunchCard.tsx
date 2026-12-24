"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  Calendar,
  Clock,
} from "lucide-react";
import { formatIstScheduleWindow } from "@/lib/schedule-utils";

interface StudentExamLaunchCardProps {
  exam: any;
  existingAttempt: any | null;
}

export default function StudentExamLaunchCard({
  exam,
  existingAttempt,
}: StudentExamLaunchCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCompleted =
    existingAttempt &&
    (existingAttempt.status === "SUBMITTED" ||
      existingAttempt.status === "TIMED_OUT" ||
      existingAttempt.status === "TERMINATED");

  const isInProgress =
    existingAttempt && existingAttempt.status === "IN_PROGRESS";

  const handleStartExam = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/student/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId: exam.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to initialize exam sitting.");
        setLoading(false);
        return;
      }

      router.push(`/student/exam/${data.attemptId}`);
    } catch {
      setError("An unexpected network error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
            {exam.course.code}
          </span>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
              isCompleted
                ? "bg-[#75837B]/10 text-[#75837B]"
                : isInProgress
                ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20 animate-pulse"
                : "bg-[#163828]/10 text-[#163828] border border-[#163828]/20"
            }`}
          >
            {isCompleted ? "Completed" : isInProgress ? "Sitting Active" : "Available Now"}
          </span>
        </div>

        <h3 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-2 mb-1">
          {exam.title}
        </h3>
        <p className="text-xs text-[#75837B] mb-3">
          {exam.course.title}
        </p>

        {/* Scheduled Date & Availability Window (Asia/Kolkata IST) */}
        {exam.startWindow && exam.endWindow && (
          <div className="mb-4 p-2.5 rounded-lg bg-[#EBF3EE]/70 border border-[#163828]/20 text-[11px] text-[#18221D] space-y-1">
            <div className="flex items-center space-x-1.5 font-semibold text-[#163828]">
              <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
              <span>
                Exam Date: {formatIstScheduleWindow(exam.startWindow, exam.endWindow).dateLabel}
              </span>
            </div>
            <div className="flex items-center space-x-1.5 font-mono text-[10px] text-[#48544E]">
              <Clock className="w-3 h-3 flex-shrink-0 text-[#163828]" />
              <span>
                Window: {formatIstScheduleWindow(exam.startWindow, exam.endWindow).startTimeLabel} –{" "}
                {formatIstScheduleWindow(exam.startWindow, exam.endWindow).endTimeLabel}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-2.5 rounded bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs">
            {error}
          </div>
        )}

        {/* Exam Parameters Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs text-[#48544E] bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] mb-4">
          <div>
            <span className="text-[#75837B] block text-[11px]">Time Limit</span>
            <span className="font-mono font-medium">{exam.durationMinutes} Minutes</span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px]">Questions</span>
            <span className="font-mono font-medium">{exam._count.questions} Items</span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px]">Total Points</span>
            <span className="font-mono font-medium">{exam.totalMarks} Points</span>
          </div>
          <div>
            <span className="text-[#75837B] block text-[11px]">Pass Standard</span>
            <span className="font-mono font-medium">{exam.passMarks} Points</span>
          </div>
        </div>

        {/* Rules Highlights */}
        {exam.rules && exam.rules.length > 0 && (
          <div className="mb-4 text-[11px] text-[#75837B] space-y-1">
            <span className="font-semibold text-[#48544E] block">Institutional Examination Rules:</span>
            {exam.rules.slice(0, 2).map((r: any) => (
              <p key={r.id} className="flex items-center">
                <ShieldCheck className="w-3 h-3 text-[#163828] mr-1.5 flex-shrink-0" />
                <span>{r.title} ({r.parameterValue})</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Action CTA */}
      <div className="pt-4 border-t border-[#E8E3DA]">
        {isCompleted ? (
          <button
            type="button"
            onClick={() => router.push(`/student/results/${existingAttempt.id}`)}
            className="w-full py-2 px-4 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#EFE9DE] text-xs font-semibold text-[#18221D] flex items-center justify-center transition-colors cursor-pointer"
          >
            <span>View Official Scorecard</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStartExam}
            disabled={loading}
            className={`w-full py-2.5 px-4 rounded-md text-xs font-semibold text-white flex items-center justify-center transition-colors shadow-sm disabled:opacity-50 cursor-pointer ${
              isInProgress
                ? "bg-[#1B663E] hover:bg-[#1B663E]/90"
                : "bg-[#163828] hover:bg-[#1E4D38]"
            }`}
          >
            <span>
              {loading
                ? "Synchronizing Session…"
                : isInProgress
                ? "Resume In-Progress Examination"
                : "Start Examination"}
            </span>
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </button>
        )}
      </div>
    </div>
  );
}
