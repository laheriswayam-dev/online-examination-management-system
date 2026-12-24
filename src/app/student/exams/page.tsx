import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import {
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Clock,
  CheckCircle,
  PlayCircle,
  AlertCircle,
  BookOpen,
  Lock,
} from "lucide-react";
import StudentExamLaunchCard from "@/components/student/StudentExamLaunchCard";
import { formatIstScheduleWindow } from "@/lib/schedule-utils";

export const dynamic = "force-dynamic";

export default async function StudentExamsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const now = new Date();

  // 1. Fetch active course enrollments
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: user.id, status: "ENROLLED" },
    include: { course: true },
  });
  const enrolledCourseIds = enrollments.map((e) => e.courseId);

  // 2. Fetch all exams for enrolled courses
  const allEnrolledExams = await prisma.exam.findMany({
    where: {
      courseId: { in: enrolledCourseIds },
      status: { in: ["ACTIVE", "SCHEDULED", "COMPLETED"] },
    },
    include: {
      course: true,
      rules: { where: { isActive: true } },
      _count: { select: { questions: true } },
      attempts: {
        where: { studentId: user.id },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { startWindow: "asc" },
  });

  // 3. Categorize into In-Progress, Available Now, Upcoming, and Closed
  const inProgressExams: any[] = [];
  const availableExams: any[] = [];
  const upcomingExams: any[] = [];
  const closedExams: any[] = [];

  for (const exam of allEnrolledExams) {
    const attempt = exam.attempts[0] || null;

    if (attempt) {
      if (attempt.status === "IN_PROGRESS" && new Date(attempt.expiresAt) > now) {
        inProgressExams.push({ exam, attempt });
      }
      // Completed attempts are NOT available in the exam hall; they belong in history!
    } else {
      const startTime = new Date(exam.startWindow);
      const endTime = new Date(exam.endWindow);

      if (exam.status === "COMPLETED") {
        closedExams.push(exam);
      } else if (startTime > now) {
        upcomingExams.push(exam);
      } else if (
        (exam.status === "SCHEDULED" || exam.status === "ACTIVE") &&
        startTime <= now &&
        endTime >= now
      ) {
        availableExams.push(exam);
      } else if (exam.status === "ACTIVE") {
        availableExams.push(exam);
      } else {
        closedExams.push(exam);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <GraduationCap className="w-4 h-4" />
              <span>Candidate Examination Runner</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Candidate Examination Hall
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Active test sittings, proctored question runners, and upcoming course evaluation timeframes.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              href="/student/history"
              className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#FBF9F5] text-[#163828] border border-[#E8E3DA] rounded-md text-xs font-semibold shadow-xs transition-colors"
            >
              Past Exam History
            </Link>
          </div>
        </div>

        {/* 1. In-Progress Exam Sessions */}
        {inProgressExams.length > 0 && (
          <section className="bg-amber-50/70 border-2 border-amber-300 rounded-xl p-6 shadow-sm">
            <div className="flex items-center space-x-2.5 mb-4">
              <Clock className="w-5 h-5 text-amber-800 animate-pulse" />
              <h2 className="font-serif text-lg font-bold text-amber-900">
                Examination Session In Progress — Action Required
              </h2>
            </div>
            <p className="text-xs text-amber-800 mb-6 max-w-2xl">
              You have an active examination attempt currently underway. Server timer synchronization is running; resume immediately to complete before expiration.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inProgressExams.map(({ exam, attempt }) => (
                <div
                  key={exam.id}
                  className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded">
                      {exam.course.code}
                    </span>
                    <h3 className="font-serif text-base font-bold text-[#18221D] mt-2">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-[#48544E] mt-1">{exam.course.title}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-amber-100 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-amber-800 font-bold">
                      Expires: {new Date(attempt.expiresAt).toLocaleTimeString()}
                    </span>
                    <Link
                      href={`/student/exam/${attempt.id}`}
                      className="px-4 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-md shadow-xs transition-colors inline-flex items-center space-x-1.5"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Resume Examination</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2. Available Examinations (Ready for sitting) */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-[#E8E3DA] pb-2">
            <PlayCircle className="w-5 h-5 text-[#163828]" />
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Available Now ({availableExams.length})
            </h2>
          </div>

          {availableExams.length === 0 ? (
            <div className="p-8 text-center text-[#75837B] bg-white border border-[#E8E3DA] rounded-xl">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-[#E8E3DA]" />
              <p className="text-sm font-medium text-[#18221D]">No examinations open for sitting right now</p>
              <p className="text-xs text-[#75837B] mt-0.5">
                Check upcoming evaluation dates below or review certified scorecards in Results.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableExams.map((exam) => (
                <StudentExamLaunchCard
                  key={exam.id}
                  exam={exam}
                  existingAttempt={null}
                />
              ))}
            </div>
          )}
        </section>

        {/* 3. Upcoming Scheduled Examinations */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-[#E8E3DA] pb-2">
            <Calendar className="w-5 h-5 text-[#75837B]" />
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Upcoming Scheduled Assessments ({upcomingExams.length})
            </h2>
          </div>

          {upcomingExams.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#75837B] bg-white border border-[#E8E3DA] rounded-xl">
              No upcoming scheduled assessments on your calendar.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingExams.map((exam) => {
                const sched = formatIstScheduleWindow(exam.startWindow, exam.endWindow);
                return (
                  <div
                    key={exam.id}
                    className="bg-white border border-[#E8E3DA] rounded-xl p-5 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                          {exam.course.code}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#163828]/10 text-[#163828] border border-[#163828]/20">
                          Upcoming
                        </span>
                      </div>
                      <h3 className="font-serif font-semibold text-base text-[#18221D] mt-1">
                        {exam.title}
                      </h3>
                      <p className="text-xs text-[#75837B] mt-0.5">{exam.course.title}</p>

                      <div className="mt-3 p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-[11px] text-[#48544E] space-y-1">
                        <div className="flex items-center space-x-1.5 font-semibold text-[#18221D]">
                          <Calendar className="w-3.5 h-3.5 text-[#163828] flex-shrink-0" />
                          <span>Exam Date: {sched.dateLabel}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 font-mono text-[10px] text-[#75837B]">
                          <Clock className="w-3 h-3 text-[#75837B] flex-shrink-0" />
                          <span>
                            Window: {sched.startTimeLabel} – {sched.endTimeLabel}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-[#E8E3DA] flex items-center justify-between font-mono text-[11px] text-[#163828]">
                          <span>Duration: {exam.durationMinutes} Minutes</span>
                          <span>{exam.totalMarks} Points</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E8E3DA] space-y-2">
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 px-3 rounded-md bg-[#E8E3DA]/60 text-[#75837B] text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Start Examination (Not Yet Open)</span>
                      </button>
                      <p className="text-[11px] text-[#75837B] text-center">
                        Permitted sitting window opens on {sched.dateLabel} at {sched.startTimeLabel}.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Closed / Past-Window Examinations Without Attempts */}
        {closedExams.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-[#E8E3DA] pb-2">
              <Lock className="w-4 h-4 text-[#75837B]" />
              <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                Closed Examination Windows ({closedExams.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {closedExams.map((exam) => {
                const sched = formatIstScheduleWindow(exam.startWindow, exam.endWindow);
                return (
                  <div
                    key={exam.id}
                    className="bg-white border border-[#E8E3DA] rounded-xl p-5 shadow-xs flex flex-col justify-between opacity-85"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                          {exam.course.code}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#75837B]/15 text-[#75837B]">
                          Closed
                        </span>
                      </div>
                      <h3 className="font-serif font-semibold text-base text-[#18221D] mt-1">
                        {exam.title}
                      </h3>
                      <p className="text-xs text-[#75837B] mt-0.5">{exam.course.title}</p>
                      <div className="mt-3 p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-[11px] text-[#75837B] space-y-1 font-mono">
                        <div>Date: {sched.dateLabel}</div>
                        <div>
                          Window: {sched.startTimeLabel} – {sched.endTimeLabel}
                        </div>
                        <div>Duration: {exam.durationMinutes} Minutes</div>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E8E3DA] space-y-1.5">
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 px-3 rounded-md bg-[#E8E3DA]/60 text-[#75837B] text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Start Examination (Window Closed)</span>
                      </button>
                      <p className="text-[11px] text-[#75837B] text-center">
                        The scheduled availability window closed on {sched.dateLabel} at {sched.endTimeLabel}.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
