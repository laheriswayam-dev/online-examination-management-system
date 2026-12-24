import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  Award,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { getStudentTranscript } from "@/lib/course-service";

export const dynamic = "force-dynamic";

export default async function StudentPerformancePage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const data = await getStudentTranscript(user.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <Award className="w-4 h-4" />
              <span>Academic Transcript & Evaluation Record</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              My Academic Performance
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Certified examination transcripts, cumulative grades, and question-level breakdowns across all enrolled curriculum.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              href="/student"
              className="px-3.5 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Active Assessments
            </Link>
            <Link
              href="/student/re-evaluations"
              className="px-3.5 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors"
            >
              Re-Evaluations
            </Link>
          </div>
        </div>

        {/* Cumulative Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-sm">
            <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
              Cumulative Average
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-bold text-[#163828]">
                {data.summary.overallAverage > 0 ? `${data.summary.overallAverage}%` : "—"}
              </span>
              <span className="text-xs text-[#75837B]">Published</span>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-sm">
            <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
              Completed Credits
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-bold text-[#18221D]">
                {data.summary.totalPublishedCredits}
              </span>
              <span className="text-xs text-[#75837B]">Credits</span>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-sm">
            <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
              Certified Exams
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-bold text-[#18221D]">
                {data.summary.totalExamsCompleted}
              </span>
              <span className="text-xs text-[#75837B]">Exams</span>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-sm">
            <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
              Enrolled Courses
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-3xl font-bold text-[#18221D]">
                {data.summary.totalCourses}
              </span>
              <span className="text-xs text-[#75837B]">Active</span>
            </div>
          </div>
        </div>

        {/* Course-Wise Breakdown */}
        <div className="space-y-6">
          <h2 className="font-serif text-xl font-semibold text-[#18221D]">
            Course-by-Course Examination History
          </h2>

          {data.courses.length === 0 ? (
            <div className="text-center py-12 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
              <BookOpen className="w-10 h-10 text-[#75837B] mx-auto mb-3" />
              <p className="text-xs text-[#75837B]">You are not currently enrolled in any academic courses.</p>
            </div>
          ) : (
            data.courses.map((course) => (
              <div
                key={course.courseId}
                className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E3DA] pb-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                        {course.code}
                      </span>
                      <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                        {course.title}
                      </h3>
                    </div>
                    <span className="text-xs text-[#75837B]">
                      {course.department} • {course.semester} ({course.academicYear}) • {course.credits} Credits
                    </span>
                  </div>

                  <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20 self-start sm:self-auto">
                    {course.enrollmentStatus}
                  </span>
                </div>

                {course.exams.length === 0 ? (
                  <div className="text-xs text-[#75837B] py-3 italic">
                    No official examination results published yet for this course.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {course.exams.map((exam) => {
                      const attempt = exam.attempt;

                      return (
                        <div
                          key={exam.examId}
                          className="p-4 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] flex flex-col justify-between space-y-3"
                        >
                          <div>
                            <div className="flex items-start justify-between">
                              <h4 className="font-serif text-base font-semibold text-[#18221D]">
                                {exam.examTitle}
                              </h4>
                              {attempt && (
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-xs font-mono font-bold ${
                                    attempt.isPassed
                                      ? "bg-[#1B663E]/10 text-[#1B663E]"
                                      : "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                                  }`}
                                >
                                  {attempt.grade}
                                </span>
                              )}
                            </div>

                            {attempt ? (
                              <div className="grid grid-cols-3 gap-2 mt-3 p-2.5 rounded bg-white border border-[#E8E3DA] text-xs text-center">
                                <div>
                                  <span className="text-[10px] text-[#75837B] block">Score</span>
                                  <span className="font-mono font-bold text-[#163828]">
                                    {attempt.totalScore}/{exam.totalMarks}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-[#75837B] block">Percentage</span>
                                  <span className="font-mono font-semibold text-[#18221D]">
                                    {attempt.percentage}%
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-[#75837B] block">Status</span>
                                  <span
                                    className={`font-semibold ${
                                      attempt.isPassed ? "text-[#1B663E]" : "text-[#8C1D2F]"
                                    }`}
                                  >
                                    {attempt.isPassed ? "PASSED" : "FAILED"}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-[#75837B] py-2">
                                Examination registered; attempt record pending.
                              </div>
                            )}
                          </div>

                          {attempt && (
                            <div className="pt-2 border-t border-[#E8E3DA]">
                              <Link
                                href={`/student/results/${attempt.attemptId}`}
                                className="w-full py-1.5 px-3 rounded bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors shadow-xs"
                              >
                                View Official Scorecard
                                <ChevronRight className="w-3.5 h-3.5 ml-1" />
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
