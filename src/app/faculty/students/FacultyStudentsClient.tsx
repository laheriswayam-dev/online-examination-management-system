"use client";

import { useState, useMemo } from "react";
import {
  Users,
  Search,
  Filter,
  GraduationCap,
  BookOpen,
  ChevronRight,
  X,
  Award,
  CheckCircle,
  Clock,
  Mail,
  Building,
} from "lucide-react";
import Link from "next/link";

interface StudentRecord {
  id: string;
  fullName: string;
  matriculationNumber: string;
  email: string;
  department: string;
  enrolledCourses: Array<{
    id: string;
    code: string;
    title: string;
    semester: string;
    academicYear: string;
    status: string;
  }>;
  attempts: Array<{
    id: string;
    examId: string;
    examTitle: string;
    totalScore: number;
    maxMarks: number;
    percentage: number;
    grade: string | null;
    status: string;
    isPublished: boolean;
    submittedAt: string | null;
  }>;
  totalAttempts: number;
  completedAttempts: number;
  publishedAttempts: number;
  averagePercentage: number | null;
}

interface CourseOption {
  id: string;
  code: string;
  title: string;
}

export default function FacultyStudentsClient({
  students,
  courses,
}: {
  students: StudentRecord[];
  courses: CourseOption[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<string>("ALL");
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.matriculationNumber.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase());

      const matchCourse =
        selectedCourse === "ALL" ||
        s.enrolledCourses.some((c) => c.id === selectedCourse);

      return matchSearch && matchCourse;
    });
  }, [students, search, selectedCourse]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <Users className="w-4 h-4" />
            <span>Academic Faculty Registry</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Assigned Students & Rosters
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Candidate directory for course enrollments, examination submissions, and certified standing.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Total Cohort: </span>
            <span className="font-bold text-[#163828] font-mono">{students.length}</span> candidates
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#75837B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, matriculation ID, or email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-[#75837B]" />
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828] w-full md:w-64"
            >
              <option value="ALL">All Assigned Courses ({courses.length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <Users className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No students found</p>
            <p className="text-xs text-[#75837B] mt-1">
              Adjust your search keywords or course filters to view candidate records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Student & ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Enrolled Course(s)</th>
                  <th className="py-3 px-4 text-center">Submissions</th>
                  <th className="py-3 px-4 text-center">Avg. Score</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredStudents.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[#FBF9F5]/50 transition-colors cursor-pointer"
                    onClick={() => setActiveStudent(s)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-[#163828] text-white flex items-center justify-center font-serif text-xs font-bold">
                          {s.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                        </div>
                        <div>
                          <p className="font-semibold text-[#18221D]">{s.fullName}</p>
                          <p className="text-[11px] font-mono text-[#75837B]">{s.matriculationNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      <span className="line-clamp-1">{s.department}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {s.enrolledCourses.map((c) => (
                          <span
                            key={c.id}
                            className="bg-[#EBF3EE] text-[#163828] font-mono text-[10px] font-semibold px-2 py-0.5 rounded border border-[#163828]/15"
                          >
                            {c.code}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-[#18221D]">
                        {s.completedAttempts} / {s.totalAttempts}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {s.averagePercentage !== null ? (
                        <span className="font-mono font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                          {s.averagePercentage}%
                        </span>
                      ) : (
                        <span className="text-[#75837B] font-mono">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveStudent(s);
                        }}
                        className="px-3 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors cursor-pointer inline-flex items-center space-x-1"
                      >
                        <span>Profile</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Profile Drawer / Modal */}
      {activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => setActiveStudent(null)}
          />
          <div className="relative w-full max-w-lg bg-[#FFFFFF] h-full shadow-2xl z-10 flex flex-col overflow-y-auto border-l border-[#E8E3DA]">
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-[#E8E3DA] flex items-center justify-between bg-[#FBF9F5]">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-[#163828] text-white flex items-center justify-center font-serif text-sm font-bold">
                  {activeStudent.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                    {activeStudent.fullName}
                  </h2>
                  <p className="text-xs font-mono text-[#75837B]">
                    {activeStudent.matriculationNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudent(null)}
                className="p-1 rounded-md text-[#75837B] hover:text-[#18221D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Content */}
            <div className="p-6 space-y-6 flex-1">
              {/* Contact & Bio Info */}
              <div className="bg-[#FBF9F5] p-4 rounded-lg border border-[#E8E3DA] space-y-2 text-xs">
                <div className="flex items-center space-x-2 text-[#48544E]">
                  <Mail className="w-4 h-4 text-[#75837B]" />
                  <span>{activeStudent.email}</span>
                </div>
                <div className="flex items-center space-x-2 text-[#48544E]">
                  <Building className="w-4 h-4 text-[#75837B]" />
                  <span>{activeStudent.department}</span>
                </div>
              </div>

              {/* Enrolled Courses */}
              <div>
                <h3 className="font-serif text-sm font-semibold text-[#18221D] mb-2 flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-[#163828]" />
                  <span>Enrolled Courses</span>
                </h3>
                <div className="space-y-2">
                  {activeStudent.enrolledCourses.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-[#FFFFFF] border border-[#E8E3DA] rounded-md text-xs flex justify-between items-center"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#163828] mr-2">
                          {c.code}
                        </span>
                        <span className="text-[#18221D] font-medium">{c.title}</span>
                      </div>
                      <span className="text-[10px] text-[#75837B] font-mono">
                        {c.semester}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Examination History & Scores */}
              <div>
                <h3 className="font-serif text-sm font-semibold text-[#18221D] mb-2 flex items-center space-x-2">
                  <Award className="w-4 h-4 text-[#163828]" />
                  <span>Examination History & Performance</span>
                </h3>
                {activeStudent.attempts.length === 0 ? (
                  <p className="text-xs text-[#75837B] py-3 text-center border border-dashed border-[#E8E3DA] rounded-md">
                    No examination records logged for this candidate.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeStudent.attempts.map((att) => (
                      <div
                        key={att.id}
                        className="p-3 bg-[#FFFFFF] border border-[#E8E3DA] rounded-md text-xs flex justify-between items-center"
                      >
                        <div>
                          <p className="font-medium text-[#18221D]">{att.examTitle}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                                att.status === "SUBMITTED" || att.status === "TIMED_OUT"
                                  ? "bg-[#EBF3EE] text-[#163828]"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {att.status}
                            </span>
                            {att.isPublished && (
                              <span className="text-[10px] bg-[#163828] text-white px-1.5 py-0.2 rounded font-bold">
                                PUBLISHED
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-bold text-sm text-[#18221D]">
                            {att.totalScore} / {att.maxMarks}
                          </p>
                          {att.grade && (
                            <span className="text-[10px] font-mono font-semibold text-[#163828]">
                              Grade {att.grade}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#E8E3DA] bg-[#FBF9F5] flex justify-end">
              <button
                type="button"
                onClick={() => setActiveStudent(null)}
                className="px-4 py-2 bg-[#163828] text-white text-xs font-medium rounded-md hover:bg-[#1E4D38] transition-colors cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
