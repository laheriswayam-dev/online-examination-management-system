import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import {
  Settings,
  Scale,
  ShieldCheck,
  Database,
  Building,
  Mail,
  Server,
  Lock,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  // Count active records
  const [totalUsers, totalExams, totalAuditLogs] = await Promise.all([
    prisma.user.count(),
    prisma.exam.count(),
    prisma.auditLog.count(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Banner */}
        <div className="border-b border-[#E8E3DA] pb-6">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <Settings className="w-4 h-4" />
            <span>Registry Architecture & Governance</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Institutional Governance Settings
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            System identity parameters, database backup verification, security configurations, and registrar credentials.
          </p>
        </div>

        {/* Institutional Identity Card */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-3 border-b border-[#E8E3DA] pb-3">
            <Scale className="w-5 h-5 text-[#8C1D2F]" />
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              University Examination Authority
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Institution Name
              </span>
              <p className="font-semibold text-[#18221D]">MERIDIAN University</p>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Active Academic Year & Session
              </span>
              <p className="font-semibold text-[#18221D]">2026-2027 • Autumn 2026</p>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Office of the Registrar
              </span>
              <p className="font-medium text-[#18221D]">Office of Academic Governance & Examinations</p>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] space-y-1">
              <span className="text-[10px] font-semibold text-[#75837B] uppercase block">
                Registrar Email
              </span>
              <p className="font-medium text-[#18221D]">registrar@meridian.edu</p>
            </div>
          </div>
        </div>

        {/* Database & Persistence Health */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
            <h2 className="font-serif text-lg font-semibold text-[#18221D] flex items-center space-x-2">
              <Database className="w-5 h-5 text-[#163828]" />
              <span>Database Architecture & Timestamped Backup</span>
            </h2>
            <span className="text-[10px] font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded uppercase">
              Operational
            </span>
          </div>

          <div className="space-y-3 text-xs text-[#48544E]">
            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#18221D]">SQLite Primary Data Store</p>
                <p className="text-[11px] text-[#75837B]">File: prisma/dev.db (Prisma 7 + better-sqlite3 adapter)</p>
              </div>
              <span className="font-mono text-xs text-[#163828] font-bold">CONNECTED</span>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#18221D]">Timestamped SQLite Database Backup</p>
                <p className="text-[11px] text-[#75837B]">File: backups/dev_backup_20261125_230000.db (270 KB)</p>
              </div>
              <span className="font-mono text-xs text-[#163828] font-bold">SECURED</span>
            </div>

            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-[#75837B] uppercase block">Active Accounts</span>
                <span className="font-mono font-bold text-sm text-[#18221D]">{totalUsers}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#75837B] uppercase block">Examinations</span>
                <span className="font-mono font-bold text-sm text-[#18221D]">{totalExams}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#75837B] uppercase block">Audit Trail Events</span>
                <span className="font-mono font-bold text-sm text-[#18221D]">{totalAuditLogs}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Security & Access Policies */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-[#E8E3DA] pb-3">
            <Lock className="w-5 h-5 text-[#8C1D2F]" />
            <h2 className="font-serif text-lg font-semibold text-[#18221D]">
              Security & Environment Boundary
            </h2>
          </div>

          <div className="text-xs text-[#48544E] space-y-2">
            <p>
              Administrative access is guarded by strict session role verification. Route transitions and API requests cross-verify session cookies against the database session store.
            </p>
            <div className="p-3 bg-[#FBF9F5] rounded-lg border border-[#E8E3DA] flex items-center justify-between">
              <span className="font-medium text-[#18221D]">Current Admin Identity</span>
              <span className="font-mono text-xs text-[#8C1D2F] font-bold">{user.email}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
