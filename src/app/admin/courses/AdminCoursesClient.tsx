"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Filter,
  Plus,
  Users,
  Award,
  GraduationCap,
  ChevronRight,
} from "lucide-react";

interface CourseItem {
  id: string;
  code: string;
  title: string;
  department: string;
  semester: string;
  academicYear: string;
  credits: number;
  description: string | null;
  enrolledCount: number;
  examCount: number;
  assignedFaculty: string[];
}

export default function AdminCoursesClient({
  courses,
}: {
  courses: CourseItem[];
}) {
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");

  const departments = useMemo(() => {
    return Array.from(new Set(courses.map((c) => c.department)));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.department.toLowerCase().includes(search.toLowerCase());

      const matchDept =
        selectedDept === "ALL" || c.department === selectedDept;

      return matchSearch && matchDept;
    });
  }, [courses, search, selectedDept]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Academic Curriculum Administration</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Curricular Course Catalogue
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            University syllabus courses, academic credit allocations, faculty appointments, and candidate enrollment cohorts.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Total Courses: </span>
            <span className="font-bold text-[#8C1D2F] font-mono">{courses.length}</span>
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
            placeholder="Search course code, title, department..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F] w-full md:w-64"
          >
            <option value="ALL">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredCourses.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <BookOpen className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No course records match</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Course Code & Title</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Semester</th>
                  <th className="py-3 px-4 text-center">Credits</th>
                  <th className="py-3 px-4 text-center">Enrollments</th>
                  <th className="py-3 px-4">Assigned Faculty</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredCourses.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20 mr-2">
                          {c.code}
                        </span>
                        <span className="font-semibold text-[#18221D]">{c.title}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      {c.department}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-[#75837B]">
                      {c.semester}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {c.credits}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#163828]">
                      {c.enrolledCount} candidates
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {c.assignedFaculty.map((f, i) => (
                          <span
                            key={i}
                            className="bg-[#F5F1EA] text-[#18221D] text-[10px] font-medium px-2 py-0.5 rounded border border-[#E8E3DA]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/faculty/courses/${c.id}`}
                        className="px-3 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors inline-flex items-center space-x-1"
                      >
                        <span>Roster</span>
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
