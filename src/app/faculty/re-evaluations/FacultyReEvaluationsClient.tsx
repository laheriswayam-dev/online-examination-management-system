"use client";

import { useState } from "react";
import {
  RotateCcw,
  Search,
  Filter,
  X,
} from "lucide-react";

interface ReEvaluationItem {
  id: string;
  studentId: string;
  student: {
    id: string;
    fullName: string;
    email: string;
    matriculationNumber: string;
  };
  exam: {
    id: string;
    title: string;
    course: {
      code: string;
      title: string;
    };
  };
  attempt: {
    id: string;
    totalScore: number;
    percentage: number;
    grade: string;
  };
  reason: string;
  explanation: string;
  originalScore: number;
  revisedScore?: number | null;
  markDifference?: number | null;
  reviewerRemarks?: string | null;
  status: string;
  createdAt?: string | Date;
  requestedAt?: string | Date;
  reviewedAt?: string | Date | null;
}

interface FacultyReEvaluationsClientProps {
  initialRequests: ReEvaluationItem[];
}

export default function FacultyReEvaluationsClient({
  initialRequests,
}: FacultyReEvaluationsClientProps) {
  const [requests, setRequests] = useState<ReEvaluationItem[]>(initialRequests);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedRequest, setSelectedRequest] = useState<ReEvaluationItem | null>(null);

  // Modal form state
  const [reviewStatus, setReviewStatus] = useState<"APPROVED" | "REJECTED" | "UNDER_REVIEW">("APPROVED");
  const [revisedScore, setRevisedScore] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filteredRequests = requests.filter((r) => {
    const matchesSearch =
      r.student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.student.matriculationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.exam.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenReview = (req: ReEvaluationItem) => {
    setSelectedRequest(req);
    setReviewStatus(req.status === "APPROVED" ? "APPROVED" : req.status === "REJECTED" ? "REJECTED" : "APPROVED");
    setRevisedScore(req.revisedScore !== null && req.revisedScore !== undefined ? String(req.revisedScore) : String(req.originalScore));
    setRemarks(req.reviewerRemarks || "");
    setErrorMessage(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    if (!remarks.trim()) {
      setErrorMessage("Substantive academic justification / examiner remarks are required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/re-evaluations/${selectedRequest.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: reviewStatus,
          revisedScore: reviewStatus === "APPROVED" ? Number(revisedScore) : selectedRequest.originalScore,
          reviewerRemarks: remarks,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit evaluation review.");
      }

      setRequests((prev) =>
        prev.map((r) => (r.id === selectedRequest.id ? data.request : r))
      );
      setSelectedRequest(null);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <RotateCcw className="w-4 h-4" />
            <span>Academic Appeals & Grievance Desk</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Student Re-Evaluations
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Review formal candidate re-evaluation requests, inspect submitted answers against rubrics, and log audited mark revisions.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs text-[#75837B]">
          <span>Pending Review:</span>
          <span className="font-mono font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
            {requests.filter((r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW").length}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#75837B] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search candidate or exam..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:outline-none focus:ring-1 focus:ring-[#163828]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="flex items-center space-x-2 text-xs text-[#75837B]">
            <Filter className="w-3.5 h-3.5" />
            <span>Appeal Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-2.5 py-1.5 text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved / Revised</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FBF9F5] border-b border-[#E8E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Course & Examination</th>
                <th className="py-3 px-4">Reason / Grievance</th>
                <th className="py-3 px-4 text-center font-mono">Original</th>
                <th className="py-3 px-4 text-center font-mono">Revised</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3DA] text-xs">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#75837B]">
                    No re-evaluation requests matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FBF9F5] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18221D]">{r.student.fullName}</div>
                      <div className="text-[11px] font-mono text-[#75837B]">{r.student.matriculationNumber}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18221D]">{r.exam.title}</div>
                      <div className="text-[11px] text-[#75837B] font-mono">{r.exam.course.code}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-[#163828] truncate">{r.reason}</div>
                      <div className="text-[11px] text-[#75837B] line-clamp-1">{r.explanation}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-[#48544E]">
                      {r.originalScore} pts
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold">
                      {r.revisedScore !== null && r.revisedScore !== undefined ? (
                        <span className="text-[#163828]">
                          {r.revisedScore} pts
                          {r.markDifference !== 0 && (
                            <span className="text-[10px] text-[#1B663E] block">
                              ({(r.markDifference || 0) > 0 ? "+" : ""}{r.markDifference})
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-[#75837B]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          r.status === "APPROVED"
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : r.status === "REJECTED"
                            ? "bg-[#8C1D2F]/10 text-[#8C1D2F] border border-[#8C1D2F]/20"
                            : "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenReview(r)}
                        className="px-2.5 py-1 rounded bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors shadow-xs"
                      >
                        Review Appeal
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Appeal Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#163828] uppercase font-bold tracking-wider">
                  Academic Grievance Adjudication
                </span>
                <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                  {selectedRequest.student.fullName} ({selectedRequest.student.matriculationNumber})
                </h3>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="p-1 rounded text-[#75837B] hover:text-[#18221D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grievance Details Box */}
            <div className="p-3 bg-[#FBF9F5] border border-[#E8E3DA] rounded-lg text-xs space-y-1.5">
              <div className="flex justify-between text-[#75837B]">
                <span>Course: <strong className="text-[#18221D]">{selectedRequest.exam.course.code}</strong></span>
                <span>Exam: <strong className="text-[#18221D]">{selectedRequest.exam.title}</strong></span>
              </div>
              <div>
                <span className="text-[#75837B] block">Grievance Category:</span>
                <span className="font-medium text-[#18221D]">{selectedRequest.reason}</span>
              </div>
              <div>
                <span className="text-[#75837B] block">Student Statement:</span>
                <p className="text-[#48544E] italic mt-0.5">"{selectedRequest.explanation}"</p>
              </div>
              <div className="pt-1 flex items-center justify-between text-[#163828] font-mono font-medium">
                <span>Original Total Marks:</span>
                <span className="text-sm font-bold">{selectedRequest.originalScore} pts</span>
              </div>
            </div>

            {errorMessage && (
              <div className="p-2.5 bg-[#8C1D2F]/10 border border-[#8C1D2F]/20 text-[#8C1D2F] rounded text-xs">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#18221D] mb-1">
                  Determination Decision:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewStatus("APPROVED")}
                    className={`py-2 px-3 rounded-md font-medium border text-center transition-colors ${
                      reviewStatus === "APPROVED"
                        ? "bg-[#163828] text-white border-[#163828]"
                        : "bg-[#FBF9F5] text-[#18221D] border-[#E8E3DA] hover:bg-[#F5F1EA]"
                    }`}
                  >
                    Adjust / Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus("REJECTED")}
                    className={`py-2 px-3 rounded-md font-medium border text-center transition-colors ${
                      reviewStatus === "REJECTED"
                        ? "bg-[#8C1D2F] text-white border-[#8C1D2F]"
                        : "bg-[#FBF9F5] text-[#18221D] border-[#E8E3DA] hover:bg-[#F5F1EA]"
                    }`}
                  >
                    Reject Appeal
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus("UNDER_REVIEW")}
                    className={`py-2 px-3 rounded-md font-medium border text-center transition-colors ${
                      reviewStatus === "UNDER_REVIEW"
                        ? "bg-[#B45309] text-white border-[#B45309]"
                        : "bg-[#FBF9F5] text-[#18221D] border-[#E8E3DA] hover:bg-[#F5F1EA]"
                    }`}
                  >
                    Under Review
                  </button>
                </div>
              </div>

              {reviewStatus === "APPROVED" && (
                <div>
                  <label className="block font-semibold text-[#18221D] mb-1">
                    Revised Total Score:
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={revisedScore}
                    onChange={(e) => setRevisedScore(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md font-mono text-sm focus:outline-none focus:ring-1 focus:ring-[#163828]"
                  />
                  <span className="text-[10px] text-[#75837B] mt-0.5 block">
                    Adjustment Delta: {Number(revisedScore) - selectedRequest.originalScore > 0 ? "+" : ""}
                    {(Number(revisedScore) - selectedRequest.originalScore).toFixed(2)} pts
                  </span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#18221D] mb-1">
                  Examiner Justification & Substantive Remarks:
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Record your rubric audit remarks and justification for mark revision or rejection..."
                  required
                  className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:outline-none focus:ring-1 focus:ring-[#163828]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E3DA]">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="px-3.5 py-1.5 rounded-md border border-[#E8E3DA] text-[#75837B] hover:bg-[#F5F1EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white font-medium shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Logging Revision..." : "Record Final Decision"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
