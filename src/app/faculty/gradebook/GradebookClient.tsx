"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  Search,
  Download,
  ChevronRight,
  X,
} from "lucide-react";

interface GradebookRecord {
  attemptId: string;
  studentId: string;
  studentName: string;
  matriculationNumber: string;
  studentEmail: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  semester: string;
  examId: string;
  examTitle: string;
  objectiveScore: number;
  descriptiveScore: number;
  penaltyScore: number;
  totalObtained: number | null;
  maximumMarks: number;
  passingMarks: number;
  percentage: number | null;
  grade: string;
  isPassed: boolean;
  evaluationStatus: string;
  resultPublicationStatus: string;
  submittedAt: string | Date | null;
  reEvaluationCount: number;
}

interface GradebookClientProps {
  initialRecords: GradebookRecord[];
  courses: Array<{ id: string; code: string; title: string }>;
  exams: Array<{ id: string; title: string; courseId: string }>;
}

export default function GradebookClient({
  initialRecords,
  courses,
  exams,
}: GradebookClientProps) {
  const [selectedCourse, setSelectedCourse] = useState<string>("ALL");
  const [selectedExam, setSelectedExam] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedRecord, setSelectedRecord] = useState<GradebookRecord | null>(null);

  const filteredRecords = initialRecords.filter((rec) => {
    const matchesCourse = selectedCourse === "ALL" || rec.courseId === selectedCourse;
    const matchesExam = selectedExam === "ALL" || rec.examId === selectedExam;
    const matchesSearch =
      rec.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.matriculationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.studentEmail.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCourse && matchesExam && matchesSearch;
  });

  const exportUrl = `/api/faculty/gradebook/export?${new URLSearchParams({
    ...(selectedCourse !== "ALL" ? { courseId: selectedCourse } : {}),
    ...(selectedExam !== "ALL" ? { examId: selectedExam } : {}),
    ...(searchTerm ? { search: searchTerm } : {}),
  }).toString()}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <Award className="w-4 h-4" />
            <span>Faculty Gradebook & Mark Central</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Course Gradebook
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Aggregated examination marks, objective scores, manual evaluations, and certification statuses for enrolled students.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <a
            href={exportUrl}
            download="meridian_gradebook_export.csv"
            className="inline-flex items-center px-3.5 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export RFC4180 CSV
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Course Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-[#75837B] uppercase tracking-wider mb-1">
            Course Filter
          </label>
          <select
            value={selectedCourse}
            onChange={(e) => {
              setSelectedCourse(e.target.value);
              setSelectedExam("ALL");
            }}
            className="w-full text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-2.5 py-1.5 text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
          >
            <option value="ALL">All Assigned Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
        </div>

        {/* Examination Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-[#75837B] uppercase tracking-wider mb-1">
            Examination Filter
          </label>
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="w-full text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-2.5 py-1.5 text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
          >
            <option value="ALL">All Examinations</option>
            {exams
              .filter((e) => selectedCourse === "ALL" || e.courseId === selectedCourse)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
          </select>
        </div>

        {/* Search Input */}
        <div>
          <label className="block text-[11px] font-semibold text-[#75837B] uppercase tracking-wider mb-1">
            Search Candidate
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#75837B] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Candidate name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-1 focus:ring-[#163828]"
            />
          </div>
        </div>
      </div>

      {/* Gradebook Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FBF9F5] border-b border-[#E8E3DA] text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4 font-mono">Student ID</th>
                <th className="py-3 px-4">Examination</th>
                <th className="py-3 px-4 text-center font-mono">Obj</th>
                <th className="py-3 px-4 text-center font-mono">Desc</th>
                <th className="py-3 px-4 text-center font-mono">Total / Max</th>
                <th className="py-3 px-4 text-center font-mono">%</th>
                <th className="py-3 px-4 text-center">Grade</th>
                <th className="py-3 px-4 text-center">Evaluation</th>
                <th className="py-3 px-4 text-center">Result Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3DA] text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-[#75837B]">
                    No examination records found matching the active filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr
                    key={`${r.studentId}-${r.examId}`}
                    className="hover:bg-[#FBF9F5] transition-colors cursor-pointer"
                    onClick={() => setSelectedRecord(r)}
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#18221D]">{r.studentName}</div>
                      <div className="text-[11px] text-[#75837B]">{r.studentEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#163828] font-medium">
                      {r.matriculationNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#18221D]">{r.examTitle}</div>
                      <div className="text-[11px] text-[#75837B] font-mono">{r.courseCode}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-[#48544E]">
                      {r.evaluationStatus === "NOT_ATTEMPTED" ? "—" : r.objectiveScore}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-[#48544E]">
                      {r.evaluationStatus === "NOT_ATTEMPTED" ? "—" : r.descriptiveScore}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-[#163828]">
                      {r.evaluationStatus === "NOT_ATTEMPTED"
                        ? `— / ${r.maximumMarks}`
                        : `${r.totalObtained} / ${r.maximumMarks}`}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-medium">
                      {r.evaluationStatus === "NOT_ATTEMPTED" ? "—" : `${r.percentage}%`}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-mono font-bold ${
                          r.evaluationStatus === "NOT_ATTEMPTED"
                            ? "bg-[#75837B]/10 text-[#75837B]"
                            : r.isPassed
                            ? "bg-[#1B663E]/10 text-[#1B663E]"
                            : "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                        }`}
                      >
                        {r.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          r.evaluationStatus === "EVALUATED"
                            ? "bg-[#1B663E]/10 text-[#1B663E]"
                            : r.evaluationStatus === "NOT_ATTEMPTED"
                            ? "bg-[#75837B]/10 text-[#75837B]"
                            : "bg-[#B45309]/10 text-[#B45309]"
                        }`}
                      >
                        {r.evaluationStatus === "NOT_ATTEMPTED" ? "Not Attempted" : r.evaluationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          r.resultPublicationStatus === "PUBLISHED"
                            ? "bg-[#163828]/10 text-[#163828] border border-[#163828]/20"
                            : r.resultPublicationStatus === "NOT_ATTEMPTED"
                            ? "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                            : "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                        }`}
                      >
                        {r.resultPublicationStatus === "NOT_ATTEMPTED" ? "Not Attempted" : r.resultPublicationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRecord(r);
                        }}
                        className="inline-flex items-center text-xs text-[#163828] hover:underline font-medium"
                      >
                        Details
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

      {/* Student Performance Record Modal / Drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-end z-50 animate-in fade-in duration-200">
          <div className="bg-[#FFFFFF] w-full max-w-lg h-full shadow-2xl flex flex-col border-l border-[#E8E3DA] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#E8E3DA] bg-[#FBF9F5] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-[#163828] uppercase font-bold tracking-wider">
                  Examination Result Record
                </span>
                <h2 className="font-serif text-xl font-semibold text-[#18221D] mt-0.5">
                  {selectedRecord.studentName}
                </h2>
                <p className="text-xs text-[#75837B] font-mono mt-0.5">
                  {selectedRecord.matriculationNumber} • {selectedRecord.courseCode}
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-md text-[#75837B] hover:text-[#18221D] hover:bg-[#EFE9DE] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="bg-[#FBF9F5] border border-[#E8E3DA] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18221D]">
                    {selectedRecord.examTitle}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      selectedRecord.resultPublicationStatus === "PUBLISHED"
                        ? "bg-[#1B663E]/10 text-[#1B663E]"
                        : selectedRecord.resultPublicationStatus === "NOT_ATTEMPTED"
                        ? "bg-[#75837B]/10 text-[#75837B]"
                        : "bg-[#B45309]/10 text-[#B45309]"
                    }`}
                  >
                    {selectedRecord.resultPublicationStatus === "NOT_ATTEMPTED" ? "Not Attempted" : selectedRecord.resultPublicationStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div className="p-2.5 rounded bg-white border border-[#E8E3DA]">
                    <span className="text-[10px] text-[#75837B] block">Objective Score</span>
                    <span className="font-mono text-sm font-semibold text-[#18221D]">
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED" ? "—" : `${selectedRecord.objectiveScore} pts`}
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#E8E3DA]">
                    <span className="text-[10px] text-[#75837B] block">Descriptive Score</span>
                    <span className="font-mono text-sm font-semibold text-[#18221D]">
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED" ? "—" : `${selectedRecord.descriptiveScore} pts`}
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#E8E3DA]">
                    <span className="text-[10px] text-[#75837B] block">Penalties Deducted</span>
                    <span className="font-mono text-sm font-semibold text-[#8C1D2F]">
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED" ? "0 pts" : `-${selectedRecord.penaltyScore} pts`}
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#E8E3DA]">
                    <span className="text-[10px] text-[#75837B] block">Final Total Obtained</span>
                    <span className="font-mono text-sm font-bold text-[#163828]">
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED"
                        ? `— / ${selectedRecord.maximumMarks}`
                        : `${selectedRecord.totalObtained} / ${selectedRecord.maximumMarks}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E8E3DA] text-xs">
                  <div>
                    <span className="text-[#75837B]">Academic Grade: </span>
                    <span className="font-mono font-bold text-[#163828] text-sm">
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED"
                        ? "—"
                        : `${selectedRecord.grade} (${selectedRecord.percentage}%)`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#75837B]">Outcome: </span>
                    <span
                      className={`font-semibold ${
                        selectedRecord.evaluationStatus === "NOT_ATTEMPTED"
                          ? "text-[#75837B]"
                          : selectedRecord.isPassed
                          ? "text-[#1B663E]"
                          : "text-[#8C1D2F]"
                      }`}
                    >
                      {selectedRecord.evaluationStatus === "NOT_ATTEMPTED"
                        ? "NOT ATTEMPTED"
                        : selectedRecord.isPassed
                        ? "PASSED"
                        : "FAILED"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {selectedRecord.evaluationStatus === "NOT_ATTEMPTED" ? (
                  <div className="p-3 rounded-md bg-[#FBF9F5] border border-[#E8E3DA] text-xs text-[#75837B] text-center">
                    Candidate is enrolled in {selectedRecord.courseCode} but has not submitted an attempt for this examination yet.
                  </div>
                ) : (
                  <Link
                    href={`/faculty/exams/${selectedRecord.examId}/evaluate`}
                    className="w-full py-2.5 px-3 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors shadow-sm"
                  >
                    Open in Evaluation Desk
                  </Link>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#E8E3DA] bg-[#FBF9F5] flex justify-end">
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 rounded-md bg-[#18221D] text-white text-xs font-medium hover:bg-[#2C3831] transition-colors"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
