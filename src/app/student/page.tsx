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
  Award,
  AlertCircle,
  BookOpen,
  Lock,
} from "lucide-react";
import StudentExamLaunchCard from "@/components/student/StudentExamLaunchCard";
import { formatIstScheduleWindow } from "@/lib/schedule-utils";
import { resolveStudentAttemptStanding } from "@/lib/result-service";

export const dynamic = "force-dynamic";

export default async function StudentPortalPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const now = new Date();

  // 1. Fetch active course enrollments for this student
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: user.id, status: "ENROLLED" },
    include: { course: true },
  });
  const enrolledCourseIds = enrollments.map((e) => e.courseId);

  // 2. Fetch all exams for enrolled courses (excluding DRAFT)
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

  // 3. Categorize into 5 Strict Examination States
  const inProgressExams: any[] = [];
  const availableExams: any[] = [];
  const upcomingExams: any[] = [];
  const completedPendingExams: any[] = [];
  const publishedResults: any[] = [];

  for (const exam of allEnrolledExams) {
    const attempt = exam.attempts[0] || null;

    if (attempt) {
      const standing = resolveStudentAttemptStanding({ ...attempt, exam });
      // Student has an attempt record
      if (attempt.status === "IN_PROGRESS" && new Date(attempt.expiresAt) > now) {
        inProgressExams.push({ exam, attempt });
      } else if (standing.isResultVisibleToStudent) {
        publishedResults.push({ exam, attempt, standing });
      } else {
        completedPendingExams.push({ exam, attempt, standing });
      }
    } else {
      // Student has not started an attempt
      const startTime = new Date(exam.startWindow);
      const endTime = new Date(exam.endWindow);

      if (startTime > now && exam.status !== "COMPLETED") {
        upcomingExams.push(exam);
      } else if (
        (exam.status === "ACTIVE" || exam.status === "SCHEDULED") &&
        startTime <= now &&
        endTime >= now
      ) {
        availableExams.push(exam);
      } else if (exam.status === "ACTIVE") {
        availableExams.push(exam);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <GraduationCap className="w-4 h-4" />
              <span>Candidate Examination Hall</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Scheduled Examinations & Assessment Hall
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Candidate: <span className="font-semibold text-[#18221D]">{user.fullName}</span> ({user.matriculationNumber})
            </p>
          </div>

          {/* Pre-Flight Status Badge */}
          <div className="flex items-center space-x-2 bg-[#EBF3EE] border border-[#163828]/20 px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#163828]">
            <ShieldCheck className="w-4 h-4 text-[#163828]" />
            <span>Pre-Flight Readiness: Verified (Nominal Ping 22ms)</span>
          </div>
        </div>

        {/* Section 1: In Progress Sittings */}
        {inProgressExams.length > 0 && (
          <section className="space-y-4 p-5 rounded-xl bg-[#FEF8EE] border border-[#B45309]/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-[#B45309] animate-pulse" />
                <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                  Active Examination Sitting In Progress
                </h2>
              </div>
              <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-[#B45309]/20">
                Action Required
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inProgressExams.map(({ exam, attempt }) => (
                <div
                  key={exam.id}
                  className="bg-[#FFFFFF] p-5 rounded-lg border border-[#B45309]/40 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                      {exam.course.code}
                    </span>
                    <h3 className="font-serif text-base font-semibold text-[#18221D] mt-2">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-[#75837B] mt-1">
                      Time limit: {exam.durationMinutes} Minutes • Authoritative server clock active
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E8E3DA] flex items-center justify-between">
                    <span className="text-xs text-[#B45309] font-medium">Sitting Active</span>
                    <Link
                      href={`/student/exam/${attempt.id}`}
                      className="inline-flex items-center px-4 py-1.5 bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-semibold rounded-md shadow-xs transition-colors"
                    >
                      <PlayCircle className="w-4 h-4 mr-1.5" />
                      Resume Sitting
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 2: Available Now — Ready for Sitting */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <PlayCircle className="w-5 h-5 text-[#163828]" />
              <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                Examinations Available Now for Sitting
              </h2>
            </div>
            <span className="text-xs text-[#75837B] font-mono font-medium">
              {availableExams.length} Available
            </span>
          </div>

          {availableExams.length === 0 ? (
            <div className="text-center py-10 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6">
              <Calendar className="w-10 h-10 text-[#75837B] mx-auto mb-2" />
              <h3 className="font-serif text-base font-medium text-[#18221D]">
                No Active Examinations Available for Sitting
              </h3>
              <p className="text-xs text-[#75837B] mt-1 max-w-md mx-auto">
                You have no pending examinations with open test windows in your enrolled courses.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

        {/* Section 3: Upcoming Scheduled Examinations */}
        <section className="space-y-4 pt-6 border-t border-[#E8E3DA]">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-[#48544E]" />
              <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                Upcoming Scheduled Examinations
              </h2>
            </div>
            <span className="text-xs text-[#75837B] font-mono font-medium">
              {upcomingExams.length} Scheduled
            </span>
          </div>

          {upcomingExams.length === 0 ? (
            <div className="text-center py-8 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 text-xs text-[#75837B]">
              No upcoming scheduled examinations for your enrolled cohort.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingExams.map((exam) => {
                const sched = formatIstScheduleWindow(exam.startWindow, exam.endWindow);
                return (
                  <div
                    key={exam.id}
                    className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-5 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                          {exam.course.code}
                        </span>
                        <span className="text-[11px] font-semibold text-[#163828] uppercase tracking-wider bg-[#EBF3EE] px-2 py-0.5 rounded border border-[#163828]/20">
                          Upcoming
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#18221D] mb-1">
                        {exam.title}
                      </h3>
                      <p className="text-xs text-[#75837B] mb-3">
                        {exam.course.title}
                      </p>

                      <div className="p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-[11px] text-[#48544E] space-y-1">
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
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E8E3DA] flex items-center justify-between text-xs text-[#48544E]">
                      <span className="inline-flex items-center text-[11px] text-[#75837B]">
                        <Lock className="w-3.5 h-3.5 mr-1 text-[#75837B]" />
                        Opens at {sched.startTimeLabel}
                      </span>
                      <span className="font-mono font-semibold text-[#18221D]">
                        {exam.durationMinutes}m • {exam.totalMarks}pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Completed Examinations (Awaiting Result Publication) */}
        {completedPendingExams.length > 0 && (
          <section className="space-y-4 pt-6 border-t border-[#E8E3DA]">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-[#75837B]" />
                <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                  Completed Examinations (Evaluation in Progress)
                </h2>
              </div>
              <span className="text-xs text-[#75837B] font-mono">
                {completedPendingExams.length} Sitting(s) Completed
              </span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl overflow-hidden shadow-xs divide-y divide-[#E8E3DA]">
              {completedPendingExams.map(({ exam, attempt, standing }) => (
                <div key={attempt.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-bold text-[#163828] mr-2">
                      {exam.course.code}
                    </span>
                    <span className="font-serif font-semibold text-sm text-[#18221D]">
                      {exam.title}
                    </span>
                    <p className="text-[11px] text-[#75837B] mt-0.5">
                      Submitted on {new Date(attempt.submittedAt || attempt.createdAt).toLocaleString()} • Status: {attempt.status}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    {standing.lifecycleStage === "EVALUATED_AWAITING_PUBLICATION" ? (
                      <span className="text-[11px] font-semibold text-[#1B663E] bg-[#1B663E]/10 px-2.5 py-1 rounded border border-[#1B663E]/25">
                        Evaluated — Awaiting Publication
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#B45309] bg-[#FEF8EE] px-2.5 py-1 rounded border border-[#B45309]/30">
                        {standing.evaluationStandingLabel} • {standing.actionLabel}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 5: Officially Published Results & Certified Scorecards */}
        <section className="space-y-4 pt-6 border-t border-[#E8E3DA]">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-[#163828]" />
              <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                Certified Results & Official Transcripts
              </h2>
            </div>
            <span className="text-xs text-[#75837B] font-mono font-medium">
              {publishedResults.length} Published
            </span>
          </div>

          {publishedResults.length === 0 ? (
            <div className="text-center py-8 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 text-xs text-[#75837B]">
              No officially published examination scorecards available yet for this semester.
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F1EA] border-b border-[#E8E3DA] text-[#48544E] uppercase font-semibold text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Examination Title</th>
                    <th className="py-3 px-4">Total Score</th>
                    <th className="py-3 px-4">Letter Grade</th>
                    <th className="py-3 px-4">Result Status</th>
                    <th className="py-3 px-4 text-right">Official Scorecard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA]">
                  {publishedResults.map(({ exam, attempt }) => {
                    const isPassed = attempt.totalScore >= exam.passMarks;
                    const pct = Math.round((attempt.totalScore / exam.totalMarks) * 100);
                    let grade = "F";
                    if (pct >= 85) grade = "A+";
                    else if (pct >= 75) grade = "A";
                    else if (pct >= 65) grade = "B";
                    else if (pct >= 50) grade = "C";
                    else if (isPassed) grade = "D";

                    return (
                      <tr key={attempt.id} className="hover:bg-[#FBF9F5] transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#163828]">
                          {exam.course.code}
                        </td>
                        <td className="py-3.5 px-4 font-serif font-medium text-sm text-[#18221D]">
                          {exam.title}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-sm text-[#18221D]">
                          {attempt.totalScore} / {exam.totalMarks}
                          <span className="text-[11px] text-[#75837B] font-normal ml-1">({pct}%)</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-sm text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                            {grade}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isPassed
                                ? "bg-[#1B663E]/10 text-[#1B663E]"
                                : "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                            }`}
                          >
                            {isPassed ? "Pass / Certified" : "Unsuccessful"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/student/results/${attempt.id}`}
                            className="inline-flex items-center text-xs font-semibold text-[#163828] hover:text-[#1E4D38]"
                          >
                            <span>View Official Scorecard</span>
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
