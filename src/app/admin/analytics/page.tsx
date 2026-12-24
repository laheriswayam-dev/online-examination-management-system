import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import {
  BarChart3,
  TrendingUp,
  Users,
  Award,
  CheckCircle,
  Clock,
  BookOpen,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  // Aggregate genuine university metrics
  const [
    totalStudents,
    totalFaculty,
    totalCourses,
    totalExams,
    totalAttempts,
    attempts,
    courses,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "FACULTY" } }),
    prisma.course.count(),
    prisma.exam.count(),
    prisma.examAttempt.count(),
    prisma.examAttempt.findMany({
      where: { status: { in: ["SUBMITTED", "TIMED_OUT"] } },
      include: {
        exam: { select: { totalMarks: true, passMarks: true, course: { select: { code: true } } } },
      },
    }),
    prisma.course.findMany({
      include: {
        enrollments: true,
        exams: {
          include: {
            attempts: {
              where: { status: { in: ["SUBMITTED", "TIMED_OUT"] } },
            },
          },
        },
      },
    }),
  ]);

  const passedAttempts = attempts.filter((a) => a.totalScore >= a.exam.passMarks).length;
  const institutionalPassRate =
    attempts.length > 0 ? Math.round((passedAttempts / attempts.length) * 100) : 0;

  const totalScoresSum = attempts.reduce((acc, a) => acc + a.totalScore, 0);
  const averageTotalMarks = attempts.reduce((acc, a) => acc + a.exam.totalMarks, 0);
  const averagePercentage =
    averageTotalMarks > 0 ? Math.round((totalScoresSum / averageTotalMarks) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
              <BarChart3 className="w-4 h-4" />
              <span>University Academic Analytics</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Institutional Performance Metrics
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Real-time statistical synthesis of candidate completion rates, syllabus efficacy, and cohort standing.
            </p>
          </div>
        </div>

        {/* High-Level Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-xl shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#75837B]">
              Institutional Pass Rate
            </span>
            <div className="text-3xl font-serif font-bold text-[#163828] mt-1 tabular-nums">
              {institutionalPassRate}%
            </div>
            <p className="text-xs text-[#75837B] mt-1">
              {passedAttempts} passed out of {attempts.length} evaluated
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-xl shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#75837B]">
              Average Cohort Score
            </span>
            <div className="text-3xl font-serif font-bold text-[#18221D] mt-1 tabular-nums">
              {averagePercentage}%
            </div>
            <p className="text-xs text-[#75837B] mt-1">Across all examined faculties</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-xl shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#75837B]">
              Total Exam Sittings
            </span>
            <div className="text-3xl font-serif font-bold text-[#18221D] mt-1 tabular-nums">
              {totalAttempts}
            </div>
            <p className="text-xs text-[#75837B] mt-1">{totalStudents} active candidates</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-xl shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#75837B]">
              Active Courses
            </span>
            <div className="text-3xl font-serif font-bold text-[#8C1D2F] mt-1 tabular-nums">
              {totalCourses}
            </div>
            <p className="text-xs text-[#75837B] mt-1">{totalFaculty} accredited examiners</p>
          </div>
        </div>

        {/* Course-by-Course Analytics Breakdown */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2 border-b border-[#E8E3DA] pb-3">
            <TrendingUp className="w-5 h-5 text-[#163828]" />
            <span>Course-Level Performance Breakdown</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {courses.map((course) => {
              const courseAttempts = course.exams.flatMap((e) => e.attempts);
              const totalSubs = courseAttempts.length;
              const avgScore =
                totalSubs > 0
                  ? Math.round(
                      (courseAttempts.reduce((acc, a) => acc + a.totalScore, 0) / totalSubs) * 10
                    ) / 10
                  : 0;

              return (
                <div
                  key={course.id}
                  className="p-4 bg-[#FBF9F5] border border-[#E8E3DA] rounded-lg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20">
                      {course.code}
                    </span>
                    <span className="text-xs text-[#75837B] font-mono">
                      {course.enrollments.length} enrolled
                    </span>
                  </div>
                  <div>
                    <h3 className="font-serif font-semibold text-sm text-[#18221D] line-clamp-1">
                      {course.title}
                    </h3>
                    <p className="text-[11px] text-[#75837B]">{course.department}</p>
                  </div>
                  <div className="pt-2 border-t border-[#E8E3DA] flex items-center justify-between text-xs">
                    <span className="text-[#75837B]">Evaluated Sittings:</span>
                    <span className="font-mono font-bold text-[#18221D]">{totalSubs}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#75837B]">Mean Marks:</span>
                    <span className="font-mono font-bold text-[#163828]">{avgScore} pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
