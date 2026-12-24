"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  PenTool,
  Search,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  Award,
  BookOpen,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

interface SubmissionItem {
  attemptId: string;
  examId: string;
  examTitle: string;
  courseCode: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  matriculationNumber: string;
  status: string;
  evaluationStatus: string;
  isGraded: boolean;
  isPublished: boolean;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxMarks: number;
  percentage: number;
  grade: string | null;
  essayCount: number;
  pendingEssays: number;
  submittedAt: string | null;
  startedAt: string;
}

export default function FacultyEvaluationClient({
  submissions,
}: {
  submissions: SubmissionItem[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const matchSearch =
        s.studentName.toLowerCase().includes(search.toLowerCase()) ||
        s.matriculationNumber.toLowerCase().includes(search.toLowerCase()) ||
        s.examTitle.toLowerCase().includes(search.toLowerCase()) ||
        s.courseCode.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "PENDING" && !s.isGraded) ||
        (statusFilter === "GRADED" && s.isGraded) ||
        (statusFilter === "PUBLISHED" && s.isPublished);

      return matchSearch && matchStatus;
    });
  }, [submissions, search, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: submissions.length,
      pending: submissions.filter((s) => !s.isGraded && s.status !== "IN_PROGRESS").length,
      graded: submissions.filter((s) => s.isGraded).length,
      published: submissions.filter((s) => s.isPublished).length,
    };
  }, [submissions]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <PenTool className="w-4 h-4" />
            <span>Candidate Evaluation Desk</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Descriptive Evaluation & Rubric Desk
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Inspect candidate submissions, grade descriptive essays against criteria rubrics, and certify examination results.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/faculty/gradebook"
            className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#FBF9F5] text-[#163828] border border-[#E8E3DA] rounded-md text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1.5"
          >
            <Award className="w-4 h-4" />
            <span>Open Gradebook</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
            Total Submissions
          </span>
          <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Awaiting Manual Rubric
          </span>
          <p className="text-2xl font-serif font-bold text-amber-800 mt-1 tabular-nums">
            {stats.pending}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
            Evaluated & Graded
          </span>
          <p className="text-2xl font-serif font-bold text-[#163828] mt-1 tabular-nums">
            {stats.graded}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
            Results Published
          </span>
          <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 tabular-nums">
            {stats.published}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#75837B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, matriculation, exam..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828] w-full md:w-56"
          >
            <option value="ALL">All Evaluation States</option>
            <option value="PENDING">Pending Manual Grading</option>
            <option value="GRADED">Fully Graded</option>
            <option value="PUBLISHED">Results Published</option>
          </select>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredSubmissions.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <PenTool className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No candidate submissions found</p>
            <p className="text-xs text-[#75837B] mt-1">
              Submissions awaiting descriptive evaluation will populate here upon candidate completion.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Examination</th>
                  <th className="py-3 px-4 text-center">Submitted At</th>
                  <th className="py-3 px-4 text-center">Auto Score</th>
                  <th className="py-3 px-4 text-center">Manual Score</th>
                  <th className="py-3 px-4 text-center">Total Score</th>
                  <th className="py-3 px-4 text-center">Evaluation Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredSubmissions.map((sub) => (
                  <tr key={sub.attemptId} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#18221D]">{sub.studentName}</p>
                      <p className="text-[11px] font-mono text-[#75837B]">{sub.matriculationNumber}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-1.5 mb-0.5">
                        <span className="font-mono text-[10px] font-bold text-[#163828] bg-[#EBF3EE] px-1.5 py-0.2 rounded border border-[#163828]/15">
                          {sub.courseCode}
                        </span>
                        <span className="font-semibold text-[#18221D]">{sub.examTitle}</span>
                      </div>
                      <span className="text-[10px] text-[#75837B] block">{sub.courseTitle}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-[#75837B]">
                      {sub.submittedAt ? (
                        <span>
                          {new Date(sub.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      ) : (
                        <span className="text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded text-[10px]">
                          In Progress
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-[#18221D]">
                      {sub.autoScore} pts
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono font-medium text-[#18221D]">
                        {sub.manualScore} pts
                      </span>
                      {sub.pendingEssays > 0 && (
                        <span className="block text-[10px] text-amber-800 font-semibold mt-0.5">
                          {sub.pendingEssays} essay(s) pending
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {sub.totalScore} / {sub.maxMarks}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          sub.isPublished
                            ? "bg-[#163828] text-white"
                            : sub.isGraded
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {sub.isPublished
                          ? "Published"
                          : sub.isGraded
                          ? "Graded"
                          : "Needs Evaluation"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/faculty/evaluate/${sub.attemptId}`}
                        className="px-3 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-medium shadow-xs transition-colors inline-flex items-center space-x-1"
                      >
                        <span>Evaluate</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
