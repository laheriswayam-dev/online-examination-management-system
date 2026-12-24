"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  Search,
  Filter,
  CheckCircle,
  Clock,
  ChevronRight,
  TrendingUp,
} from "lucide-react";

interface ExamResultOverview {
  id: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  totalMarks: number;
  passMarks: number;
  isResultPublished: boolean;
  resultsPublishedAt: string | null;
  publishedByName: string;
  submittedCount: number;
  passCount: number;
  failCount: number;
  averageScore: number;
  highestScore: number;
  status: string;
}

export default function AdminResultsClient({
  exams,
}: {
  exams: ExamResultOverview[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        e.courseTitle.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "PUBLISHED" && e.isResultPublished) ||
        (statusFilter === "UNPUBLISHED" && !e.isResultPublished);

      return matchSearch && matchStatus;
    });
  }, [exams, search, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: exams.length,
      published: exams.filter((e) => e.isResultPublished).length,
      unpublished: exams.filter((e) => !e.isResultPublished).length,
    };
  }, [exams]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <Award className="w-4 h-4" />
            <span>Academic Certification & Results Registry</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Institutional Results Publication
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            University-wide oversight of finalized examination scorecards, cohort grade distributions, and publication certifications.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Published Courses: </span>
            <span className="font-bold text-[#163828] font-mono">{stats.published}</span>
            <span className="text-[#75837B]"> / {stats.total}</span>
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
            placeholder="Search course code, exam title..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F] w-full md:w-56"
          >
            <option value="ALL">All Publication States</option>
            <option value="PUBLISHED">Certified & Published</option>
            <option value="UNPUBLISHED">Pending Publication</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredExams.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <Award className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No examination result records match</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Examination & Course</th>
                  <th className="py-3 px-4 text-center">Submissions</th>
                  <th className="py-3 px-4 text-center">Pass / Fail</th>
                  <th className="py-3 px-4 text-center">Average Marks</th>
                  <th className="py-3 px-4 text-center">Highest</th>
                  <th className="py-3 px-4 text-center">Publication Status</th>
                  <th className="py-3 px-4 text-right">Oversight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredExams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20">
                          {ex.courseCode}
                        </span>
                        <span className="font-semibold text-[#18221D]">{ex.title}</span>
                      </div>
                      <p className="text-[11px] text-[#75837B] mt-0.5">{ex.courseTitle}</p>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {ex.submittedCount}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span className="text-[#163828] font-bold">{ex.passCount} pass</span>
                      <span className="text-[#75837B] mx-1">/</span>
                      <span className="text-red-700">{ex.failCount} fail</span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {ex.averageScore} / {ex.totalMarks}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#163828]">
                      {ex.highestScore}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {ex.isResultPublished ? (
                        <div>
                          <span className="text-[10px] font-bold bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded-full uppercase">
                            Published
                          </span>
                          <span className="text-[9px] text-[#75837B] font-mono block mt-0.5">
                            {ex.resultsPublishedAt ? new Date(ex.resultsPublishedAt).toLocaleDateString() : "Certified"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full uppercase border border-amber-200">
                          Under Review
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/faculty/gradebook`}
                        className="px-3 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors inline-flex items-center space-x-1"
                      >
                        <span>Gradebook</span>
                        <ChevronRight className="w-3.5 h-3.5" />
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
