import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import SimulatedProctorBadge from "@/components/SimulatedProctorBadge";
import Link from "next/link";
import {
  Scale,
  BookOpen,
  Users,
  CheckCircle,
  Clock,
  ShieldAlert,
  FileText,
  Activity,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  // Parallel server data fetching (Vercel React Best Practices: async-parallel)
  const [
    totalExams,
    activeExams,
    totalStudents,
    totalFaculty,
    totalAttempts,
    pendingGrading,
    recentExams,
    liveAttempts,
    auditLogs,
  ] = await Promise.all([
    prisma.exam.count(),
    prisma.exam.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "FACULTY" } }),
    prisma.examAttempt.count(),
    prisma.examAttempt.count({
      where: { isGraded: false, status: { in: ["SUBMITTED", "TIMED_OUT"] } },
    }),
    prisma.exam.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        course: true,
        createdBy: { select: { fullName: true } },
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.examAttempt.findMany({
      where: { status: "IN_PROGRESS" },
      include: {
        student: { select: { fullName: true, matriculationNumber: true } },
        exam: { select: { title: true, durationMinutes: true } },
        telemetryEvents: { orderBy: { recordedAt: "desc" }, take: 1 },
      },
      take: 6,
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true, role: true } },
      },
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
              <Scale className="w-4 h-4" />
              <span>Office of the Registrar & Academic Governance</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Institutional Examination Console
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              University-wide session telemetry, examination scheduling, and audit oversight.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <SimulatedProctorBadge />
          </div>
        </div>

        {/* High-Level Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between text-[#75837B] mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Examinations</span>
              <Activity className="w-4 h-4 text-[#163828]" />
            </div>
            <div className="text-3xl font-serif font-semibold text-[#18221D] tabular-nums">
              {activeExams}
            </div>
            <p className="text-xs text-[#75837B] mt-1">out of {totalExams} scheduled</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between text-[#75837B] mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Candidate Cohorts</span>
              <Users className="w-4 h-4 text-[#1B663E]" />
            </div>
            <div className="text-3xl font-serif font-semibold text-[#18221D] tabular-nums">
              {totalStudents}
            </div>
            <p className="text-xs text-[#75837B] mt-1">{totalFaculty} accredited examiners</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between text-[#75837B] mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Submissions</span>
              <CheckCircle className="w-4 h-4 text-[#163828]" />
            </div>
            <div className="text-3xl font-serif font-semibold text-[#18221D] tabular-nums">
              {totalAttempts}
            </div>
            <p className="text-xs text-[#75837B] mt-1">across university semesters</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] p-5 rounded-lg shadow-sm">
            <div className="flex items-center justify-between text-[#75837B] mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending Evaluation</span>
              <Clock className="w-4 h-4 text-[#B45309]" />
            </div>
            <div className="text-3xl font-serif font-semibold text-[#B45309] tabular-nums">
              {pendingGrading}
            </div>
            <p className="text-xs text-[#75837B] mt-1">awaiting faculty rubric scoring</p>
          </div>
        </div>

        {/* Governance Oversight Quick Actions */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-[#8C1D2F] uppercase tracking-wider">
              Registry Oversight Consoles:
            </span>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <Link
              href="/faculty/courses"
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Course Rosters & Enrollments
            </Link>
            <Link
              href="/faculty/gradebook"
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Institution Gradebook
            </Link>
            <Link
              href="/faculty/re-evaluations"
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Re-Evaluations & Appeals
            </Link>
            <Link
              href="/faculty/analytics"
              className="px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FBF9F5] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors"
            >
              Curricular Analytics
            </Link>
          </div>
        </div>

        {/* Global Proctoring Telemetry Center (Simulated) */}
        <section className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-[#E8E3DA] pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-[#163828]" />
                <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                  Live Examination Telemetry Center
                </h2>
              </div>
              <p className="text-xs text-[#75837B] mt-0.5">
                Real-time monitor of running student exam sessions across university faculties.
              </p>
            </div>
            <SimulatedProctorBadge />
          </div>

          {liveAttempts.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#75837B] bg-[#FBF9F5] rounded-lg border border-dashed border-[#E8E3DA]">
              No candidate attempts currently in progress.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveAttempts.map((attempt) => (
                <div
                  key={attempt.id}
                  className="p-4 rounded-lg border border-[#E8E3DA] bg-[#FBF9F5] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1B663E] mr-1.5 animate-pulse" />
                        ACTIVE
                      </span>
                      <span className="text-[11px] font-mono text-[#75837B]">
                        {attempt.student.matriculationNumber}
                      </span>
                    </div>
                    <h3 className="font-serif font-semibold text-sm text-[#18221D]">
                      {attempt.student.fullName}
                    </h3>
                    <p className="text-xs text-[#48544E] mt-1 line-clamp-1">
                      {attempt.exam.title}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E8E3DA] flex items-center justify-between text-xs text-[#75837B]">
                    <span>
                      {attempt.telemetryEvents.length > 0
                        ? `Heartbeat active`
                        : "Connected"}
                    </span>
                    <span className="font-mono text-[11px] text-[#163828]">
                      SIMULATED
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Two-Column Grid: Scheduled Exams & Audit Trail */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Scheduled Exams */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b border-[#E8E3DA] pb-3">
              <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center">
                <BookOpen className="w-4 h-4 mr-2 text-[#163828]" />
                University Examination Register
              </h2>
              <span className="text-xs text-[#75837B] font-mono">{totalExams} Total</span>
            </div>

            <div className="space-y-3">
              {recentExams.map((exam) => (
                <div
                  key={exam.id}
                  className="p-3.5 rounded-lg border border-[#E8E3DA] bg-[#FBF9F5] flex items-center justify-between hover:bg-[#FFFFFF] transition-colors"
                >
                  <div className="max-w-[70%]">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-semibold text-[#163828]">
                        {exam.course.code}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.2 rounded-full uppercase ${
                          exam.status === "ACTIVE"
                            ? "bg-[#1B663E]/10 text-[#1B663E]"
                            : "bg-[#75837B]/10 text-[#75837B]"
                        }`}
                      >
                        {exam.status}
                      </span>
                    </div>
                    <h3 className="font-serif text-sm font-medium text-[#18221D] mt-1 line-clamp-1">
                      {exam.title}
                    </h3>
                    <p className="text-[11px] text-[#75837B] mt-0.5">
                      Examiner: {exam.createdBy.fullName} • {exam._count.questions} questions
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-sm font-semibold text-[#18221D] block">
                      {exam._count.attempts}
                    </span>
                    <span className="text-[10px] text-[#75837B] uppercase">Attempts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Institutional Audit Trail */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b border-[#E8E3DA] pb-3">
              <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center">
                <FileText className="w-4 h-4 mr-2 text-[#163828]" />
                System Audit Trail
              </h2>
              <span className="text-xs text-[#75837B] font-mono">Immutable Log</span>
            </div>

            <div className="space-y-2.5">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-md border border-[#E8E3DA]/80 bg-[#FBF9F5] text-xs flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-2 h-2 rounded-full bg-[#163828]" />
                    <div>
                      <span className="font-mono font-semibold text-[#18221D]">
                        {log.action}
                      </span>
                      <p className="text-[11px] text-[#75837B]">
                        By {log.user?.fullName || "System Service"} ({log.user?.role || "SYSTEM"})
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[#75837B] tabular-nums">
                    {new Date(log.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
