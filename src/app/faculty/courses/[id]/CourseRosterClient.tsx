"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  ArrowLeft,
  ChevronRight,
  X,
  BookOpen,
} from "lucide-react";

interface StudentRosterItem {
  studentId: string;
  name: string;
  matriculationNumber: string;
  email: string;
  enrollmentStatus: string;
  enrolledAt: string | Date;
  semester: string;
  academicYear: string;
  examsAttemptedCount: number;
  completedExamsCount: number;
  pendingEvaluationsCount: number;
  averagePublishedScore: number;
}

interface CourseRosterProps {
  course: {
    id: string;
    code: string;
    title: string;
    department: string;
    semester: string;
    academicYear: string;
    credits: number;
  };
  initialStudents: StudentRosterItem[];
}

export default function CourseRosterClient({ course, initialStudents }: CourseRosterProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedStudent, setSelectedStudent] = useState<StudentRosterItem | null>(null);
  const [studentDetail, setStudentDetail] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const filteredStudents = initialStudents.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.matriculationNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || student.enrollmentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenStudent = async (student: StudentRosterItem) => {
    setSelectedStudent(student);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/faculty/courses/${course.id}/roster?studentId=${student.studentId}`);
      if (res.ok) {
        const data = await res.json();
        setStudentDetail(data.studentPerformance || null);
      }
    } catch (err) {
      console.error("Failed to load student performance details:", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <Link
            href="/faculty/courses"
            className="inline-flex items-center text-xs font-semibold text-[#163828] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Assigned Courses
          </Link>
          <div className="flex items-center space-x-3">
            <span className="font-mono text-sm font-bold bg-[#EBF3EE] text-[#163828] px-2.5 py-0.5 rounded border border-[#163828]/20">
              {course.code}
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18221D]">
              {course.title}
            </h1>
          </div>
          <p className="text-xs text-[#75837B] mt-1">
            {course.department} • {course.semester} ({course.academicYear}) • {course.credits} Credits • {initialStudents.length} Candidates Enrolled
          </p>
        </div>

        {/* Quick Links */}
        <div className="flex items-center space-x-2">
          <Link
            href={`/faculty/gradebook?courseId=${course.id}`}
            className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
          >
            Course Gradebook
          </Link>
          <Link
            href={`/faculty`}
            className="px-3 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-xs font-medium text-white transition-colors"
          >
            Exam Studio
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#75837B] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by candidate name, ID or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md focus:outline-none focus:ring-1 focus:ring-[#163828]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="flex items-center space-x-2 text-xs text-[#75837B]">
            <Filter className="w-3.5 h-3.5" />
            <span>Enrollment Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-2.5 py-1.5 text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
          >
            <option value="ALL">All Statuses</option>
            <option value="ENROLLED">Enrolled</option>
            <option value="AUDIT">Audit</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FBF9F5] border-b border-[#E8E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4 font-mono">Student ID</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Exams Attempted</th>
                <th className="py-3 px-4 text-center">Completed</th>
                <th className="py-3 px-4 text-center">Avg Published Score</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3DA] text-xs">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#75837B]">
                    No enrolled candidates matching the selected search criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.studentId}
                    className="hover:bg-[#FBF9F5] transition-colors cursor-pointer"
                    onClick={() => handleOpenStudent(student)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18221D]">{student.name}</div>
                      <div className="text-[11px] text-[#75837B]">{student.email}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#163828] font-medium">
                      {student.matriculationNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          student.enrollmentStatus === "ENROLLED"
                            ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                            : "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                        }`}
                      >
                        {student.enrollmentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {student.examsAttemptedCount}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {student.completedExamsCount}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-medium">
                      {student.averagePublishedScore > 0 ? (
                        <span className="text-[#163828]">{student.averagePublishedScore}%</span>
                      ) : (
                        <span className="text-[#75837B]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenStudent(student);
                        }}
                        className="inline-flex items-center text-xs text-[#163828] hover:underline font-medium"
                      >
                        Performance Record
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Detail Drawer */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-end z-50 animate-in fade-in duration-200">
          <div className="bg-[#FFFFFF] w-full max-w-xl h-full shadow-2xl flex flex-col border-l border-[#E8E3DA] overflow-hidden">
            {/* Drawer Header */}
            <div className="p-6 border-b border-[#E8E3DA] bg-[#FBF9F5] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-[#163828] uppercase font-bold tracking-wider">
                  Academic Performance Profile
                </span>
                <h2 className="font-serif text-xl font-semibold text-[#18221D] mt-0.5">
                  {selectedStudent.name}
                </h2>
                <p className="text-xs text-[#75837B] font-mono mt-0.5">
                  {selectedStudent.matriculationNumber} • {selectedStudent.email}
                </p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-md text-[#75837B] hover:text-[#18221D] hover:bg-[#EFE9DE] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loadingDetail ? (
                <div className="py-12 text-center text-xs text-[#75837B]">
                  Loading academic performance records...
                </div>
              ) : !studentDetail || studentDetail.attempts.length === 0 ? (
                <div className="text-center py-12 bg-[#FBF9F5] border border-[#E8E3DA] rounded-xl p-6">
                  <BookOpen className="w-8 h-8 text-[#75837B] mx-auto mb-2" />
                  <p className="text-xs text-[#75837B]">
                    No examination attempts logged for this student in {course.code}.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {studentDetail.attempts.map((att: any) => (
                    <div
                      key={att.id}
                      className="border border-[#E8E3DA] rounded-xl p-4 bg-[#FFFFFF] shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[11px] font-semibold text-[#163828] uppercase tracking-wider">
                            Attempt #{att.attemptNumber}
                          </span>
                          <h3 className="font-serif text-base font-semibold text-[#18221D]">
                            {att.examTitle}
                          </h3>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            att.isPublished
                              ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                              : "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                          }`}
                        >
                          {att.isPublished ? "Official Published" : "Provisional Draft"}
                        </span>
                      </div>

                      {/* Score Breakdown Cards */}
                      <div className="grid grid-cols-4 gap-2 text-center p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-xs">
                        <div>
                          <span className="text-[10px] text-[#75837B] block">Objective</span>
                          <span className="font-mono font-medium text-[#18221D]">{att.autoScore} pts</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#75837B] block">Descriptive</span>
                          <span className="font-mono font-medium text-[#18221D]">{att.manualScore} pts</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#75837B] block">Total</span>
                          <span className="font-mono font-bold text-[#163828]">
                            {att.totalScore}/{att.maxMarks}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#75837B] block">Grade</span>
                          <span className="font-mono font-bold text-[#163828]">
                            {att.grade || "N/A"}
                          </span>
                        </div>
                      </div>

                      {/* Question level evaluations */}
                      <div className="space-y-2 pt-2">
                        <span className="text-[11px] font-semibold text-[#18221D] block">
                          Question Evaluation Items ({att.answers.length}):
                        </span>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                          {att.answers.map((ans: any, idx: number) => (
                            <div
                              key={ans.questionId}
                              className="p-2 rounded bg-[#FBF9F5] border border-[#E8E3DA] text-xs flex items-center justify-between"
                            >
                              <div className="pr-2 truncate max-w-xs">
                                <span className="font-semibold text-[#18221D]">Q{idx + 1}: </span>
                                <span className="text-[#48544E]">{ans.prompt}</span>
                              </div>
                              <div className="font-mono font-medium text-right shrink-0">
                                <span className="text-[#163828] font-bold">{ans.awardedPoints}</span>
                                <span className="text-[#75837B]">/{ans.maxPoints} pts</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Re-evaluations if any */}
                      {att.reEvaluations && att.reEvaluations.length > 0 && (
                        <div className="p-3 bg-[#EBF3EE] border border-[#163828]/20 rounded-lg text-xs space-y-1">
                          <span className="font-semibold text-[#163828] block">
                            Re-Evaluation History ({att.reEvaluations[0].status}):
                          </span>
                          <p className="text-[#48544E]">
                            Grievance: {att.reEvaluations[0].explanation}
                          </p>
                          {att.reEvaluations[0].reviewerRemarks && (
                            <p className="text-[#163828] font-medium">
                              Faculty Remarks: {att.reEvaluations[0].reviewerRemarks}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#E8E3DA] bg-[#FBF9F5] flex justify-end">
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-md bg-[#163828] text-white text-xs font-medium hover:bg-[#1E4D38] transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
