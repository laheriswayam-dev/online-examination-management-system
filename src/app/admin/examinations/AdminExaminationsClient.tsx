"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  Filter,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

interface ExamItem {
  id: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  createdBy: string;
  startWindow: string;
  endWindow: string;
  durationMinutes: number;
  totalMarks: number;
  passMarks: number;
  status: string;
  isResultPublished: boolean;
  questionCount: number;
  submissionCount: number;
  pendingGrading: number;
}

export default function AdminExaminationsClient({
  exams,
}: {
  exams: ExamItem[];
}) {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        e.createdBy.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        selectedStatus === "ALL" || e.status === selectedStatus;

      return matchSearch && matchStatus;
    });
  }, [exams, search, selectedStatus]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <FileText className="w-4 h-4" />
            <span>Registry Examination Oversight</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Institutional Examination Register
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            University-wide schedule of course evaluations, examination timeframes, candidate submissions, and certified result standing.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Total Exams: </span>
            <span className="font-bold text-[#8C1D2F] font-mono">{exams.length}</span>
          </div>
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
            placeholder="Search exam title, course code, examiner..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F] w-full md:w-56"
          >
            <option value="ALL">All Examination States</option>
            <option value="ACTIVE">Active (In Session)</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredExams.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <FileText className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No examination records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Examination & Course</th>
                  <th className="py-3 px-4">Author / Faculty</th>
                  <th className="py-3 px-4">Schedule Window</th>
                  <th className="py-3 px-4 text-center">Duration</th>
                  <th className="py-3 px-4 text-center">Questions</th>
                  <th className="py-3 px-4 text-center">Submissions</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Oversight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredExams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20 mr-2">
                          {ex.courseCode}
                        </span>
                        <span className="font-semibold text-[#18221D]">{ex.title}</span>
                      </div>
                      <p className="text-[11px] text-[#75837B] mt-0.5 line-clamp-1">{ex.courseTitle}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      {ex.createdBy}
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      <span>{new Date(ex.startWindow).toLocaleDateString()}</span>
                      <span className="text-[10px] text-[#75837B] font-mono block">
                        {new Date(ex.startWindow).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {ex.durationMinutes}m
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {ex.questionCount}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono font-bold text-[#18221D]">{ex.submissionCount}</span>
                      {ex.pendingGrading > 0 && (
                        <span className="block text-[10px] font-semibold text-amber-700 bg-amber-50 px-1 py-0.2 rounded mt-0.5">
                          {ex.pendingGrading} unread
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          ex.status === "ACTIVE"
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : ex.status === "SCHEDULED"
                            ? "bg-[#163828]/10 text-[#163828] border border-[#163828]/20"
                            : ex.status === "DRAFT"
                            ? "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                            : "bg-[#18221D]/10 text-[#18221D] border border-[#18221D]/20"
                        }`}
                      >
                        {ex.status}
                      </span>
                      {ex.isResultPublished && (
                        <span className="block text-[9px] font-bold text-[#163828] mt-1 font-mono uppercase">
                          ✓ Published
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <Link
                          href={`/faculty/exams/${ex.id}`}
                          className="px-2.5 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors"
                        >
                          Studio
                        </Link>
                        {ex.status === "ACTIVE" && (
                          <Link
                            href={`/faculty/exams/${ex.id}/proctor`}
                            className="px-2.5 py-1 bg-[#1B663E]/10 hover:bg-[#1B663E]/20 text-[#1B663E] rounded border border-[#1B663E]/30 text-xs font-medium transition-colors"
                          >
                            Proctor
                          </Link>
                        )}
                      </div>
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
