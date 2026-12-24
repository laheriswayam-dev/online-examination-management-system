"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, AlertTriangle } from "lucide-react";

interface PublishResultsControlProps {
  examId: string;
  isResultPublished: boolean;
  publishedAt?: string | Date | null;
  pendingCount: number;
  totalSubmissions: number;
}

export default function PublishResultsControl({
  examId,
  isResultPublished,
  publishedAt,
  pendingCount,
  totalSubmissions,
}: PublishResultsControlProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePublish = async (force = false) => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/faculty/results/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, action: "publish", force }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to publish results.");
      }

      setSuccessMsg(data.message || "Results successfully published.");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleUnpublish = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/faculty/results/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, action: "unpublish" }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to revert results.");
      }

      setSuccessMsg("Results reverted to provisional draft status.");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Award className="w-4 h-4 text-[#163828]" />
            <span className="font-serif text-base font-semibold text-[#18221D]">
              Institutional Result Publication
            </span>
          </div>
          <p className="text-xs text-[#75837B] mt-0.5">
            Certify marks and release official scorecards to student portals. Students cannot view marks until published.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {isResultPublished ? (
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Officially Published {publishedAt ? `(${new Date(publishedAt).toLocaleDateString()})` : ""}
              </span>
              <button
                onClick={handleUnpublish}
                disabled={loading}
                className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#75837B] transition-colors"
              >
                {loading ? "Reverting..." : "Revert to Draft"}
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20">
                {totalSubmissions === 0
                  ? "Draft / Awaiting Submissions"
                  : pendingCount > 0
                  ? "Evaluation in Progress"
                  : "Ready for Publication"}
              </span>
              <button
                onClick={() => handlePublish(false)}
                disabled={loading || totalSubmissions === 0}
                title={
                  totalSubmissions === 0
                    ? "No eligible completed submissions are available to publish"
                    : "Certify and publish official examination results"
                }
                className="px-3.5 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Publishing..." : "Publish Official Results"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Explanation when zero eligible submissions exist */}
      {!isResultPublished && totalSubmissions === 0 && (
        <div className="p-3 rounded-lg bg-[#F5F1EA] border border-[#E8E3DA] text-[#48544E] text-xs flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-[#75837B] shrink-0" />
          <span>
            No eligible submissions are available. Official results can only be published after at least one examination submission has been completed and evaluated.
          </span>
        </div>
      )}

      {/* Warning if pending descriptive evaluations exist */}
      {!isResultPublished && pendingCount > 0 && (
        <div className="p-3 rounded-lg bg-[#B45309]/10 border border-[#B45309]/20 text-[#B45309] text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {pendingCount} candidate submission(s) have unevaluated descriptive essays. Publication requires completing all rubrics.
            </span>
          </div>
          <button
            onClick={() => handlePublish(true)}
            className="text-[11px] font-bold underline hover:text-[#8C1D2F] ml-2 shrink-0"
          >
            Force Publish Anyway
          </button>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-md bg-[#8C1D2F]/10 border border-[#8C1D2F]/20 text-[#8C1D2F] text-xs">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-md bg-[#1B663E]/10 border border-[#1B663E]/20 text-[#1B663E] text-xs">
          {successMsg}
        </div>
      )}
    </div>
  );
}
