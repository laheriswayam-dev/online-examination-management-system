"use client";

import Link from "next/link";
import {
  GraduationCap,
  ShieldAlert,
  ArrowRight,
  BookOpen,
  Scale,
  Clock,
} from "lucide-react";
import Navbar from "@/components/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={null} />

      {/* Hero Section */}
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto">
          {/* Institutional Badge */}
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full border border-[#163828]/20 bg-[#EBF3EE] text-[#163828] text-xs font-medium tracking-wide mb-6">
            <span className="w-2 h-2 rounded-full bg-[#163828]" />
            <span>ACADEMIC ASSESSMENT PLATFORM — AUTUMN TERM 2026</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#18221D] font-normal tracking-tight leading-[1.15] mb-6">
            Institutional Rigor. <br />
            <span className="italic font-normal text-[#163828]">
              Uncompromising Academic Integrity.
            </span>
          </h1>

          <p className="text-lg text-[#48544E] font-normal leading-relaxed mb-10 max-w-2xl mx-auto">
            MERIDIAN is a server-authoritative university examination system.
            Engineered with dynamic rule versioning, objective auto-scoring,
            faculty rubric evaluation, and simulated invigilation telemetry.
          </p>

          {/* Institutional Portal Overview */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-[0_4px_20px_-4px_rgba(24,34,29,0.06)] text-left mb-16">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#18221D] mb-1">
                  Institutional Gateways
                </h2>
                <p className="text-xs text-[#75837B]">
                  Sign in with your institutional credentials to access your role-based portal:
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-[#FFFFFF] text-xs font-semibold transition-colors shadow-sm shrink-0"
              >
                <span>Sign In to Portal</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Admin Portal */}
              <div className="p-4 rounded-lg border border-[#E8E3DA] bg-[#FBF9F5] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded bg-[#8C1D2F]/10 text-[#8C1D2F] flex items-center justify-center mb-3">
                    <Scale className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-medium text-base text-[#18221D]">
                    Institutional Admin
                  </h3>
                  <p className="text-xs text-[#75837B] mt-1">
                    University-wide governance, exam policies, audit logs, and registry oversight.
                  </p>
                </div>
                <div className="mt-4 text-xs font-semibold text-[#8C1D2F] pt-2 border-t border-[#E8E3DA]">
                  Governance Portal (/admin)
                </div>
              </div>

              {/* Faculty Portal */}
              <div className="p-4 rounded-lg border border-[#E8E3DA] bg-[#FBF9F5] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded bg-[#163828]/10 text-[#163828] flex items-center justify-center mb-3">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-medium text-base text-[#18221D]">
                    Faculty Examiner
                  </h3>
                  <p className="text-xs text-[#75837B] mt-1">
                    Question bank, blueprint coverage, scheduling, grading, and gradebook exports.
                  </p>
                </div>
                <div className="mt-4 text-xs font-semibold text-[#163828] pt-2 border-t border-[#E8E3DA]">
                  Examiner Studio (/faculty)
                </div>
              </div>

              {/* Student Portal */}
              <div className="p-4 rounded-lg border border-[#E8E3DA] bg-[#FBF9F5] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded bg-[#1B663E]/10 text-[#1B663E] flex items-center justify-center mb-3">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif font-medium text-base text-[#18221D]">
                    Student Examinee
                  </h3>
                  <p className="text-xs text-[#75837B] mt-1">
                    Timed examination hall, submission history, published scorecards, and re-evaluations.
                  </p>
                </div>
                <div className="mt-4 text-xs font-semibold text-[#1B663E] pt-2 border-t border-[#E8E3DA]">
                  Examination Hall (/student)
                </div>
              </div>
            </div>
          </div>

          {/* Pillars of Meridian */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="border border-[#E8E3DA] bg-[#FFFFFF] p-5 rounded-lg">
              <Clock className="w-5 h-5 text-[#163828] mb-3" />
              <h4 className="font-serif font-medium text-[#18221D] mb-1">
                Server-Authoritative Clock
              </h4>
              <p className="text-xs text-[#48544E] leading-relaxed">
                Candidate examination clocks are enforced on the server. Attempts automatically freeze and evaluate upon expiration regardless of client network drops.
              </p>
            </div>

            <div className="border border-[#E8E3DA] bg-[#FFFFFF] p-5 rounded-lg">
              <Scale className="w-5 h-5 text-[#163828] mb-3" />
              <h4 className="font-serif font-medium text-[#18221D] mb-1">
                Dynamic Rule Engine
              </h4>
              <p className="text-xs text-[#48544E] leading-relaxed">
                Exam policies (tab allowances, navigation backtracking) carry full version histories with recorded justifications and audit timestamps.
              </p>
            </div>

            <div className="border border-[#E8E3DA] bg-[#FFFFFF] p-5 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-[#163828] mb-3" />
              <h4 className="font-serif font-medium text-[#18221D] mb-1">
                Simulated Proctoring Feed
              </h4>
              <p className="text-xs text-[#48544E] leading-relaxed">
                Safe demonstration invigilation console displaying simulated candidate heartbeats, tab blur counts, anomaly alerts, and intervention controls.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="border-t border-[#E8E3DA] bg-[#FFFFFF] py-6 text-center text-xs text-[#75837B]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between">
          <p>© 2026 MERIDIAN Examination Management System. All rights reserved.</p>
          <p className="font-mono text-[11px] mt-2 sm:mt-0">
            Design: Refined Academic Minimalism • Next.js 16 • SQLite Prisma ORM
          </p>
        </div>
      </footer>
    </div>
  );
}
