import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import {
  Settings,
  GraduationCap,
  Mail,
  Building,
  ShieldCheck,
  BookOpen,
  Calendar,
  Lock,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentSettingsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  // Fetch active enrollments
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: user.id },
    include: { course: true },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Banner */}
        <div className="border-b border-[#E8E3DA] pb-6">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <Settings className="w-4 h-4" />
            <span>Candidate Credentials & Registry</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Student Profile & Preferences
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Matriculation credentials, academic faculty registration, active course cohort enrollments, and session security.
          </p>
        </div>

        {/* Profile Card */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-[#163828] text-white flex items-center justify-center font-serif text-2xl font-bold">
              {user.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#18221D]">
                {user.fullName}
              </h2>
              <div className="flex items-center space-x-2 mt-1">
                <span className="bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  Matriculated Candidate
                </span>
                <span className="text-xs font-mono font-bold text-[#163828]">
                  {user.matriculationNumber || "MER-2026-CS882"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E8E3DA] text-xs">
            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Institutional Email
              </span>
              <p className="font-medium text-[#18221D] flex items-center space-x-2">
                <Mail className="w-4 h-4 text-[#75837B]" />
                <span>{user.email}</span>
              </p>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Academic Department
              </span>
              <p className="font-medium text-[#18221D] flex items-center space-x-2">
                <Building className="w-4 h-4 text-[#75837B]" />
                <span>{user.department || "Department of Computer Science & Engineering"}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Enrolled Courses */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
            <h3 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2">
              <BookOpen className="w-5 h-5 text-[#163828]" />
              <span>Registered Course Enrollments</span>
            </h3>
            <span className="text-xs font-mono text-[#75837B]">
              {enrollments.length} Course(s)
            </span>
          </div>

          <div className="space-y-2">
            {enrollments.map((enr) => (
              <div
                key={enr.id}
                className="p-3 bg-[#FBF9F5] border border-[#E8E3DA] rounded-lg flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded mr-2">
                    {enr.course.code}
                  </span>
                  <span className="font-medium text-[#18221D]">
                    {enr.course.title}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#75837B]">
                  {enr.semester} • {enr.course.credits} Credits
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Security & Access */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
            <h3 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-[#163828]" />
              <span>Candidate Security Guard</span>
            </h3>
            <span className="text-[10px] font-bold text-[#1B663E] bg-[#EBF3EE] px-2 py-0.5 rounded uppercase">
              Authenticated Session
            </span>
          </div>

          <div className="space-y-3 text-xs text-[#48544E]">
            <p>
              Your examination session is protected by cryptographic token issuance and HTTP-only cookie security.
            </p>
            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#18221D]">Proctoring Telemetry Authorization</p>
                <p className="text-[11px] text-[#75837B]">Required for taking online proctored examinations</p>
              </div>
              <span className="font-mono text-xs text-[#163828] font-bold">ACTIVE</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
