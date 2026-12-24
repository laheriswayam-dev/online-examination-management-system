"use client";

import { useState, useMemo } from "react";
import {
  GraduationCap,
  Search,
  Filter,
  Mail,
  Building,
  BookOpen,
  Calendar,
  X,
  ChevronRight,
} from "lucide-react";

interface FacultyItem {
  id: string;
  fullName: string;
  email: string;
  department: string;
  createdAt: string;
  assignedCourses: Array<{
    id: string;
    code: string;
    title: string;
    role: string;
  }>;
  examsCount: number;
}

export default function AdminFacultyClient({
  faculty,
}: {
  faculty: FacultyItem[];
}) {
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [activeFaculty, setActiveFaculty] = useState<FacultyItem | null>(null);

  const departments = useMemo(() => {
    return Array.from(new Set(faculty.map((f) => f.department)));
  }, [faculty]);

  const filteredFaculty = useMemo(() => {
    return faculty.filter((f) => {
      const matchSearch =
        f.fullName.toLowerCase().includes(search.toLowerCase()) ||
        f.email.toLowerCase().includes(search.toLowerCase()) ||
        f.department.toLowerCase().includes(search.toLowerCase());

      const matchDept =
        selectedDept === "ALL" || f.department === selectedDept;

      return matchSearch && matchDept;
    });
  }, [faculty, search, selectedDept]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <GraduationCap className="w-4 h-4" />
            <span>Academic Faculty Administration</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Faculty Appointments & Instructors
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Registry of accredited university examiners, department affiliations, and course assignments.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Total Faculty: </span>
            <span className="font-bold text-[#8C1D2F] font-mono">{faculty.length}</span>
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
            placeholder="Search instructor name, email, department..."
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
        {filteredFaculty.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <GraduationCap className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No faculty records match</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Assigned Courses</th>
                  <th className="py-3 px-4 text-center">Authored Exams</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredFaculty.map((f) => (
                  <tr
                    key={f.id}
                    className="hover:bg-[#FBF9F5]/50 transition-colors cursor-pointer"
                    onClick={() => setActiveFaculty(f)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-[#163828] text-white flex items-center justify-center font-serif text-xs font-bold">
                          {f.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                        </div>
                        <div>
                          <p className="font-semibold text-[#18221D]">{f.fullName}</p>
                          <p className="text-[11px] font-mono text-[#75837B]">{f.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#48544E]">
                      {f.department}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {f.assignedCourses.map((c) => (
                          <span
                            key={c.id}
                            className="bg-[#EBF3EE] text-[#163828] font-mono text-[10px] font-semibold px-2 py-0.5 rounded border border-[#163828]/15"
                          >
                            {c.code}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {f.examsCount}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-[10px] font-bold bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded uppercase">
                        Accredited
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveFaculty(f);
                        }}
                        className="px-3 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors cursor-pointer inline-flex items-center space-x-1"
                      >
                        <span>Details</span>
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

      {/* Faculty Drawer */}
      {activeFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setActiveFaculty(null)} />
          <div className="relative w-full max-w-lg bg-[#FFFFFF] h-full shadow-2xl z-10 flex flex-col overflow-y-auto border-l border-[#E8E3DA]">
            <div className="px-6 py-5 border-b border-[#E8E3DA] flex items-center justify-between bg-[#FBF9F5]">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-[#163828] text-white flex items-center justify-center font-serif text-sm font-bold">
                  {activeFaculty.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                    {activeFaculty.fullName}
                  </h2>
                  <p className="text-xs text-[#75837B]">
                    Faculty Member
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFaculty(null)}
                className="p-1 rounded-md text-[#75837B] hover:text-[#18221D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 text-xs">
              <div className="bg-[#FBF9F5] p-4 rounded-lg border border-[#E8E3DA] space-y-2">
                <div className="flex items-center space-x-2 text-[#48544E]">
                  <Mail className="w-4 h-4 text-[#75837B]" />
                  <span>{activeFaculty.email}</span>
                </div>
                <div className="flex items-center space-x-2 text-[#48544E]">
                  <Building className="w-4 h-4 text-[#75837B]" />
                  <span>{activeFaculty.department}</span>
                </div>
                <div className="flex items-center space-x-2 text-[#48544E]">
                  <Calendar className="w-4 h-4 text-[#75837B]" />
                  <span>Appointed since {new Date(activeFaculty.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-sm font-semibold text-[#18221D] mb-2 flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-[#163828]" />
                  <span>Assigned Courses & Modules</span>
                </h3>
                <div className="space-y-2">
                  {activeFaculty.assignedCourses.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-[#FFFFFF] border border-[#E8E3DA] rounded-md flex justify-between items-center"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#163828] mr-2">{c.code}</span>
                        <span className="text-[#18221D] font-medium">{c.title}</span>
                      </div>
                      <span className="text-[10px] text-[#75837B] font-mono">{c.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E8E3DA] bg-[#FBF9F5] flex justify-end">
              <button
                type="button"
                onClick={() => setActiveFaculty(null)}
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
