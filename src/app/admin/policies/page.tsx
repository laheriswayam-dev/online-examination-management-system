import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import {
  Sliders,
  ShieldCheck,
  Clock,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
  Award,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPoliciesPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  // Fetch all active exam rules across exams to summarize active policy baselines
  const rules = await prisma.examRule.findMany({
    include: {
      exam: {
        select: { id: true, title: true, course: { select: { code: true } } },
      },
      versions: { orderBy: { version: "desc" }, take: 1 },
    },
    orderBy: { ruleKey: "asc" },
  });

  const ruleStats = {
    totalRulesConfigured: rules.length,
    activeRules: rules.filter((r) => r.isActive).length,
    tabSwitchRules: rules.filter((r) => r.ruleKey.includes("TAB")).length,
    browserLockRules: rules.filter((r) => r.ruleKey.includes("BROWSER") || r.ruleKey.includes("LOCK")).length,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
              <Sliders className="w-4 h-4" />
              <span>Academic Governance & Examination Directives</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Institutional Examination Policies
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Configurable institutional exam defaults, proctoring parameters, grading thresholds, and re-evaluation governance.
            </p>
          </div>
        </div>

        {/* Policy Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
              Standard Pass Threshold
            </span>
            <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 font-mono">
              40.0%
            </p>
            <p className="text-[11px] text-[#75837B] mt-0.5">Senate Academic Standard</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
              Tab-Switch Allowance
            </span>
            <p className="text-2xl font-serif font-bold text-[#163828] mt-1 font-mono">
              3 Strikes
            </p>
            <p className="text-[11px] text-[#75837B] mt-0.5">Session Telemetry Alert</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C1D2F]">
              Re-Evaluation Window
            </span>
            <p className="text-2xl font-serif font-bold text-[#8C1D2F] mt-1 font-mono">
              14 Days
            </p>
            <p className="text-[11px] text-[#75837B] mt-0.5">Post-Result Publication</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
              Server Timer Sync
            </span>
            <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 font-mono">
              Strict
            </p>
            <p className="text-[11px] text-[#75837B] mt-0.5">Authoritative Expiration</p>
          </div>
        </div>

        {/* Detailed Policy Standards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2 border-b border-[#E8E3DA] pb-3">
              <ShieldCheck className="w-5 h-5 text-[#163828]" />
              <span>Assessment Security & Proctoring Directives</span>
            </h2>

            <div className="space-y-3 text-xs text-[#48544E]">
              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Browser Lock & Focus Detection</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Candidate window blur and tab switches trigger proctoring telemetry heartbeats recorded in the examination audit log.
                </p>
              </div>

              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Server-Authoritative Clock Verification</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Submission deadlines are computed and enforced strictly by server-side UTC timestamps, preventing client-side clock tampering.
                </p>
              </div>

              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Single-Sitting Integrity</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Once an attempt is submitted or expired, subsequent re-initialization is rejected at the database level.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2 border-b border-[#E8E3DA] pb-3">
              <Award className="w-5 h-5 text-[#8C1D2F]" />
              <span>Grading & Re-Evaluation Governance</span>
            </h2>

            <div className="space-y-3 text-xs text-[#48544E]">
              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Negative Marking Parameters</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Faculty may configure per-question negative penalties only when the course examination blueprint authorizes objective deductions.
                </p>
              </div>

              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Appeal Justification Requirement</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Re-evaluation mark revisions require mandatory written examiner rationale before scorecards are officially republished.
                </p>
              </div>

              <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA]">
                <p className="font-semibold text-[#18221D]">Result Publication Certification</p>
                <p className="text-[11px] text-[#75837B] mt-1">
                  Examination results remain unviewable to candidates until certified and published by the assigned course faculty or registrar.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Exam Rules Sample */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Active Institutional Rules Registry ({rules.length} Instances)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-2.5 px-3">Rule Directive</th>
                  <th className="py-2.5 px-3">Course & Exam</th>
                  <th className="py-2.5 px-3 text-center">Current Parameter</th>
                  <th className="py-2.5 px-3 text-center">Version</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA]">
                {rules.slice(0, 8).map((r) => (
                  <tr key={r.id} className="hover:bg-[#FBF9F5]/50">
                    <td className="py-3 px-3">
                      <span className="font-mono text-xs font-bold text-[#18221D]">{r.ruleKey}</span>
                      <p className="text-[11px] text-[#75837B] mt-0.5">{r.title}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[10px] bg-[#EBF3EE] text-[#163828] px-1.5 py-0.2 rounded mr-1.5">
                        {r.exam.course.code}
                      </span>
                      <span className="text-[#18221D]">{r.exam.title}</span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-[#163828]">
                      {r.parameterValue}
                    </td>
                    <td className="py-3 px-3 text-center font-mono">
                      v{r.version}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="text-[10px] font-bold bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded uppercase">
                        Enforced
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
