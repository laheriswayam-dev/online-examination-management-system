"use client";

import { useState, useEffect } from "react";
import { Trash2, Archive, AlertTriangle, ShieldAlert, X } from "lucide-react";

export interface DeleteModalPaperInfo {
  id: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  status: string;
  totalQuestions: number;
  totalAttempts: number;
  isResultPublished?: boolean;
}

interface DeletePaperModalProps {
  open: boolean;
  paper: DeleteModalPaperInfo | null;
  onClose: () => void;
  onSuccess: (result: { deleted?: boolean; archived?: boolean; message: string }) => void;
}

export default function DeletePaperModal({
  open,
  paper,
  onClose,
  onSuccess,
}: DeletePaperModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canArchiveFallback, setCanArchiveFallback] = useState(false);

  useEffect(() => {
    if (open && paper) {
      setError(null);
      setCanArchiveFallback(
        paper.totalAttempts > 0 || Boolean(paper.isResultPublished)
      );
    }
  }, [open, paper]);

  if (!open || !paper) return null;

  const hasAttempts = paper.totalAttempts > 0 || Boolean(paper.isResultPublished);

  const handleAction = async (mode: "DELETE" | "ARCHIVE") => {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/exams/${paper.id}?mode=${mode}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Operation blocked by data integrity policy.");
        if (data.canArchive) {
          setCanArchiveFallback(true);
        }
        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      onSuccess({
        deleted: data.deleted,
        archived: data.archived,
        message: data.message || "Question paper updated.",
      });
    } catch (err: any) {
      setError(err.message || "Network error while processing request.");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute top-4 right-4 text-[#75837B] hover:text-[#18221D] p-1 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start space-x-3 border-b border-[#E8E3DA] pb-3 mb-4">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              hasAttempts
                ? "bg-[#B45309]/10 text-[#B45309]"
                : "bg-[#8C1D2F]/10 text-[#8C1D2F]"
            }`}
          >
            {hasAttempts ? <ShieldAlert className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Delete Question Paper Confirmation
            </h2>
            <p className="text-xs text-[#75837B]">
              Review examination lifecycle status and academic record integrity rules.
            </p>
          </div>
        </div>

        {/* Paper Details Summary */}
        <div className="mb-4 p-3.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium">Paper Title:</span>
            <span className="font-serif font-semibold text-[#18221D]">{paper.title}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium">Course:</span>
            <span className="font-mono font-bold text-[#163828]">
              {paper.courseCode} — {paper.courseTitle}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium">Current Lifecycle Status:</span>
            <span className="font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#E8E3DA]/60 text-[#18221D]">
              {paper.status}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium">Authoring & Attempt Ledger:</span>
            <span className="font-mono text-[#48544E]">
              {paper.totalQuestions} Question(s) • {paper.totalAttempts} Student Attempt(s)
            </span>
          </div>
        </div>

        {/* Consequence Explanation */}
        {hasAttempts ? (
          <div className="mb-4 p-3.5 rounded-lg bg-[#B45309]/10 border border-[#B45309]/30 text-xs text-[#48544E] space-y-1.5">
            <div className="flex items-center space-x-1.5 font-semibold text-[#B45309]">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Academic Transcript Protection Active ({paper.totalAttempts} Attempt Record(s))</span>
            </div>
            <p className="leading-relaxed">
              This question paper already has recorded student examination attempts or published results.
              Permanent deletion is blocked to preserve student gradebooks, scorecards, and institutional audit history.
            </p>
            <p className="leading-relaxed font-medium text-[#18221D]">
              You may verify the deletion block below or choose <strong>Cancel & Archive Paper</strong> to immediately remove this paper from active student availability while preserving all historical student records.
            </p>
          </div>
        ) : (
          <div className="mb-4 p-3.5 rounded-lg bg-[#8C1D2F]/10 border border-[#8C1D2F]/25 text-xs text-[#48544E] space-y-1.5">
            <div className="flex items-center space-x-1.5 font-semibold text-[#8C1D2F]">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>What happens when this paper is deleted:</span>
            </div>
            <ul className="list-disc list-inside space-y-1">
              <li>
                The question paper <strong>{paper.title}</strong> ({paper.status}) and its{" "}
                {paper.totalQuestions} authored question(s), blueprint targets, and rule configurations will be permanently removed.
              </li>
              {paper.status !== "DRAFT" && (
                <li>
                  The scheduled examination will be immediately withdrawn from all Student Examination Hall portals.
                </li>
              )}
              <li>This paper has 0 student attempts, so no student transcripts are affected.</li>
              <li>An immutable deletion entry will be recorded in the institutional Audit Trail.</li>
            </ul>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs font-medium">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-[#E8E3DA] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 border border-[#E8E3DA] rounded-md text-xs font-medium text-[#48544E] hover:bg-[#FBF9F5] cursor-pointer"
          >
            Cancel
          </button>

          {canArchiveFallback && paper.status !== "ARCHIVED" && (
            <button
              type="button"
              onClick={() => handleAction("ARCHIVE")}
              disabled={submitting}
              className="px-4 py-2 bg-[#B45309] hover:bg-[#92400E] text-white rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{submitting ? "Archiving..." : "Cancel & Archive Paper"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleAction("DELETE")}
            disabled={submitting}
            className="px-4 py-2 bg-[#8C1D2F] hover:bg-[#6E1523] text-white rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 inline-flex items-center space-x-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {submitting ? "Processing..." : "Confirm Permanent Delete"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
