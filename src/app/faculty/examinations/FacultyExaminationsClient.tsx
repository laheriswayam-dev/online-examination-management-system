"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  Filter,
  Plus,
  Clock,
  Calendar,
  CheckCircle,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import CreateExamModal from "@/components/faculty/CreateExamModal";

interface ExamItem {
  id: string;
  title: string;
  description: string | null;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  durationMinutes: number;
  startWindow: string;
  endWindow: string;
  totalMarks: number;
  passMarks: number;
  status: string;
  isResultPublished: boolean;
  questionCount: number;
  submissionCount: number;
  pendingGradingCount: number;
  createdAt: string;
}

interface CourseOption {
  id: string;
  code: string;
  title: string;
}

export default function FacultyExaminationsClient({
  exams,
  courses,
}: {
  exams: ExamItem[];
  courses: CourseOption[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        e.courseTitle.toLowerCase().includes(search.toLowerCase());

      const matchCourse =
        selectedCourse === "ALL" || e.courseId === selectedCourse;

      const matchStatus =
        selectedStatus === "ALL" || e.status === selectedStatus;

      return matchSearch && matchCourse && matchStatus;
    });
  }, [exams, search, selectedCourse, selectedStatus]);

  const stats = useMemo(() => {
    return {
      total: exams.length,
      active: exams.filter((e) => e.status === "ACTIVE").length,
      scheduled: exams.filter((e) => e.status === "SCHEDULED").length,
      drafts: exams.filter((e) => e.status === "DRAFT").length,
      completed: exams.filter((e) => e.status === "COMPLETED").length,
    };
  }, [exams]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <FileText className="w-4 h-4" />
            <span>Curricular Assessment Register</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Course Examination Register
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Comprehensive lifecycle ledger of drafting, scheduling, administering, and grading course assessments.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <CreateExamModal />
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
            Total Examinations
          </span>
          <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
            Active Sitting Now
          </span>
          <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 tabular-nums">
            {stats.active}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
            Upcoming / Scheduled
          </span>
          <p className="text-2xl font-serif font-bold text-[#163828] mt-1 tabular-nums">
            {stats.scheduled}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
            Draft Blueprints
          </span>
          <p className="text-2xl font-serif font-bold text-[#75837B] mt-1 tabular-nums">
            {stats.drafts}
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
            placeholder="Search by title, course code, or name..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          >
            <option value="ALL">All Assigned Courses ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          >
            <option value="ALL">All Lifecycle States</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {/* Examinations Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredExams.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <FileText className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No examinations match criteria</p>
            <p className="text-xs text-[#75837B] mt-1 mb-4">
              Try adjusting filters or schedule a new examination.
            </p>
            <CreateExamModal />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Course & Title</th>
                  <th className="py-3 px-4">Schedule Window</th>
                  <th className="py-3 px-4 text-center">Duration</th>
                  <th className="py-3 px-4 text-center">Questions & Marks</th>
                  <th className="py-3 px-4 text-center">Submissions</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredExams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/15 mr-2">
                          {exam.courseCode}
                        </span>
                        <Link
                          href={`/faculty/exams/${exam.id}`}
                          className="font-semibold text-[#18221D] hover:underline"
                        >
                          {exam.title}
                        </Link>
                        <p className="text-[11px] text-[#75837B] mt-0.5 line-clamp-1">
                          {exam.courseTitle}
                        </p>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#75837B]" />
                        <span>{new Date(exam.startWindow).toLocaleDateString()}</span>
                      </div>
                      <span className="text-[10px] text-[#75837B] font-mono block mt-0.5">
                        {new Date(exam.startWindow).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — {new Date(exam.endWindow).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {exam.durationMinutes}m
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono font-bold text-[#18221D]">
                        {exam.questionCount} Qs
                      </span>
                      <span className="text-[11px] text-[#75837B] block font-mono">
                        ({exam.totalMarks} pts)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono font-bold text-[#18221D]">
                        {exam.submissionCount}
                      </span>
                      {exam.pendingGradingCount > 0 && (
                        <span className="block text-[10px] font-mono font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded mt-0.5">
                          {exam.pendingGradingCount} unread
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          exam.status === "ACTIVE"
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : exam.status === "SCHEDULED"
                            ? "bg-[#163828]/10 text-[#163828] border border-[#163828]/20"
                            : exam.status === "DRAFT"
                            ? "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                            : "bg-[#18221D]/10 text-[#18221D] border border-[#18221D]/20"
                        }`}
                      >
                        {exam.status}
                      </span>
                      {exam.isResultPublished && (
                        <span className="block text-[9px] font-bold text-[#163828] mt-1 font-mono uppercase">
                          ✓ Published
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <Link
                          href={`/faculty/exams/${exam.id}`}
                          className="px-2.5 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors"
                          title="Open Question Paper Studio"
                        >
                          Studio
                        </Link>
                        {exam.status === "ACTIVE" && (
                          <Link
                            href={`/faculty/exams/${exam.id}/proctor`}
                            className="px-2.5 py-1 bg-[#1B663E]/10 hover:bg-[#1B663E]/20 text-[#1B663E] rounded border border-[#1B663E]/30 text-xs font-medium transition-colors"
                            title="Open Live Proctor Console"
                          >
                            Proctor
                          </Link>
                        )}
                        <Link
                          href={`/faculty/exams/${exam.id}/evaluate`}
                          className="px-2.5 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#48544E] rounded border border-[#E8E3DA] text-xs font-medium transition-colors"
                          title="Open Candidate Evaluation Desk"
                        >
                          Evaluate
                        </Link>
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
