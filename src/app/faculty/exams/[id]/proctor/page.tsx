"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import SimulatedProctorBadge from "@/components/SimulatedProctorBadge";
import {
  ArrowLeft,
  Activity,
  ShieldAlert,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import type { SessionUser } from "@/types";

export default function FacultyProctorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const examId = resolvedParams.id;

  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Intervention Modal State
  const [selectedAttempt, setSelectedAttempt] = useState<any | null>(null);
  const [interventionAction, setInterventionAction] = useState<"ADD_TIME" | "WARN_STUDENT" | "TERMINATE_SESSION">("ADD_TIME");
  const [additionalMinutes, setAdditionalMinutes] = useState(5);
  const [interventionMessage, setInterventionMessage] = useState("");
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchLiveSessions = async () => {
    try {
      const authRes = await fetch("/api/auth/me");
      if (authRes.ok) {
        const authData = await authRes.json();
        setCurrentUser(authData.user);
      }

      const res = await fetch(`/api/proctor/live-sessions?examId=${examId}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data.liveSessions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveSessions();
    const interval = setInterval(fetchLiveSessions, 10000); // Polling telemetry
    return () => clearInterval(interval);
  }, [examId]);

  const handleIntervene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttempt) return;

    try {
      const res = await fetch("/api/proctor/intervene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: selectedAttempt.id,
          action: interventionAction,
          additionalMinutes: interventionAction === "ADD_TIME" ? additionalMinutes : undefined,
          message: interventionMessage || `Proctor intervention: ${interventionAction}`,
        }),
      });

      if (res.ok) {
        setActionSuccess(`Intervention applied to ${selectedAttempt.student.fullName}.`);
        setSelectedAttempt(null);
        setInterventionMessage("");
        fetchLiveSessions();
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href={`/faculty/exams/${examId}`}
            className="inline-flex items-center text-xs font-medium text-[#75837B] hover:text-[#18221D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Question Studio & Rules
          </Link>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                setRefreshing(true);
                fetchLiveSessions();
              }}
              disabled={refreshing}
              className="inline-flex items-center px-3 py-1.5 rounded border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-xs font-medium text-[#18221D] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh Telemetry
            </button>
            <SimulatedProctorBadge />
          </div>
        </div>

        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-[#163828] uppercase tracking-wider mb-1">
              <Activity className="w-4 h-4" />
              <span>Simulated Invigilation Console</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#18221D]">
              Live Examination Monitor
            </h1>
            <p className="text-xs text-[#75837B] mt-0.5">
              Live heartbeat telemetry, tab focus monitoring, and candidate intervention controls.
            </p>
          </div>

          <div className="flex items-center space-x-4 bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] text-xs">
            <div>
              <span className="text-[#75837B] block text-[11px]">Active Candidates</span>
              <span className="font-mono font-bold text-[#18221D]">
                {sessions.filter((s) => s.status === "IN_PROGRESS").length} Online
              </span>
            </div>
            <div className="border-l border-[#E8E3DA] pl-4">
              <span className="text-[#75837B] block text-[11px]">Flagged Anomalies</span>
              <span className="font-mono font-bold text-[#8C1D2F]">
                {sessions.filter((s) => s.hasAnomaly).length} Flagged
              </span>
            </div>
          </div>
        </div>

        {actionSuccess && (
          <div className="p-3 rounded-md bg-[#1B663E]/10 border border-[#1B663E]/30 text-[#1B663E] text-xs font-medium flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            {actionSuccess}
          </div>
        )}

        {/* Candidate Telemetry Grid */}
        {loading ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8 text-xs text-[#75837B]">
            Connecting to proctoring telemetry stream...
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <ShieldAlert className="w-10 h-10 text-[#75837B] mx-auto mb-3" />
            <h2 className="font-serif text-base font-semibold text-[#18221D]">
              No Candidate Sessions Recorded
            </h2>
            <p className="text-xs text-[#75837B] mt-1 max-w-md mx-auto">
              When candidates launch the examination attempt from their portal, their live heartbeats and focus events will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => {
              const isTerminated = session.status === "TERMINATED";
              const isSubmitted = session.status === "SUBMITTED" || session.status === "TIMED_OUT";

              return (
                <div
                  key={session.id}
                  className={`bg-[#FFFFFF] border rounded-xl p-5 shadow-sm flex flex-col justify-between transition-all ${
                    session.hasAnomaly
                      ? "border-[#8C1D2F]/50 ring-1 ring-[#8C1D2F]/30"
                      : "border-[#E8E3DA]"
                  }`}
                >
                  <div>
                    {/* Header: Status and Matriculation */}
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isTerminated
                            ? "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                            : isSubmitted
                            ? "bg-[#75837B]/10 text-[#75837B]"
                            : session.hasAnomaly
                            ? "bg-[#8C1D2F]/10 text-[#8C1D2F] animate-pulse"
                            : "bg-[#1B663E]/10 text-[#1B663E]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            isTerminated
                              ? "bg-[#8C1D2F]"
                              : isSubmitted
                              ? "bg-[#75837B]"
                              : session.hasAnomaly
                              ? "bg-[#8C1D2F]"
                              : "bg-[#1B663E] animate-ping"
                          }`}
                        />
                        {session.status}
                      </span>

                      <span className="font-mono text-xs text-[#75837B]">
                        {session.student.matriculationNumber}
                      </span>
                    </div>

                    <h3 className="font-serif font-semibold text-base text-[#18221D]">
                      {session.student.fullName}
                    </h3>
                    <p className="text-xs text-[#75837B] mb-4">
                      {session.student.department || session.student.email}
                    </p>

                    {/* Telemetry Stats Box */}
                    <div className="bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] space-y-2 text-xs mb-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B] flex items-center">
                          <Clock className="w-3.5 h-3.5 mr-1 text-[#75837B]" />
                          Remaining Clock:
                        </span>
                        <span className="font-mono font-bold text-[#18221D] tabular-nums">
                          {Math.floor(session.remainingSeconds / 60)}m {session.remainingSeconds % 60}s
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B] flex items-center">
                          <AlertTriangle className="w-3.5 h-3.5 mr-1 text-[#B45309]" />
                          Tab Blur Count:
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            session.hasAnomaly ? "text-[#8C1D2F]" : "text-[#18221D]"
                          }`}
                        >
                          {session.tabSwitchCount} / {session.maxTabSwitches} Limit
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-[#E8E3DA]/60 text-[11px] text-[#75837B]">
                        <span>Heartbeat Ping:</span>
                        <span className="font-mono text-[#163828]">
                          {session.latestHeartbeat?.details?.latencyMs
                            ? `${session.latestHeartbeat.details.latencyMs}ms (Active)`
                            : "Simulated nominal"}
                        </span>
                      </div>
                    </div>

                    {session.hasAnomaly && (
                      <div className="mb-4 p-2 rounded bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-[11px] font-medium flex items-center">
                        <AlertTriangle className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                        <span>Candidate exceeded tab switch threshold limit.</span>
                      </div>
                    )}
                  </div>

                  {/* Proctor Intervention Trigger */}
                  <div className="pt-3 border-t border-[#E8E3DA]">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAttempt(session);
                        setInterventionAction("ADD_TIME");
                        setInterventionMessage("");
                      }}
                      disabled={isTerminated || isSubmitted}
                      className="w-full py-1.5 px-3 rounded bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <span>Execute Intervention</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal: Proctor Intervention */}
        {selectedAttempt && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-md w-full p-6 shadow-2xl">
              <div className="border-b border-[#E8E3DA] pb-3 mb-4">
                <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                  Intervene in Candidate Session
                </h3>
                <p className="text-xs text-[#75837B]">
                  Candidate: <span className="font-bold text-[#18221D]">{selectedAttempt.student.fullName}</span> ({selectedAttempt.student.matriculationNumber})
                </p>
              </div>

              <form onSubmit={handleIntervene} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Intervention Action
                  </label>
                  <select
                    value={interventionAction}
                    onChange={(e: any) => setInterventionAction(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                  >
                    <option value="ADD_TIME">Grant Additional Time (+Minutes)</option>
                    <option value="WARN_STUDENT">Issue Formal Warning Notice</option>
                    <option value="TERMINATE_SESSION">Terminate Examination Session</option>
                  </select>
                </div>

                {interventionAction === "ADD_TIME" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Additional Minutes to Grant
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={additionalMinutes}
                      onChange={(e) => setAdditionalMinutes(parseInt(e.target.value, 10))}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Reason / Official Warning Message
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={interventionMessage}
                    onChange={(e) => setInterventionMessage(e.target.value)}
                    placeholder="Document the justification for this invigilator action..."
                    className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                  />
                </div>

                <div className="pt-3 border-t border-[#E8E3DA] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAttempt(null)}
                    className="px-3 py-1.5 border border-[#E8E3DA] rounded text-xs text-[#75837B]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-4 py-1.5 text-white rounded text-xs font-medium ${
                      interventionAction === "TERMINATE_SESSION"
                        ? "bg-[#8C1D2F] hover:bg-[#8C1D2F]/90"
                        : "bg-[#163828] hover:bg-[#1E4D38]"
                    }`}
                  >
                    Confirm Intervention
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
