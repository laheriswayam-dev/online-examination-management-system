"use client";

import { useState, useMemo } from "react";
import {
  ShieldCheck,
  Search,
  Filter,
  Calendar,
  Terminal,
  Activity,
  User,
} from "lucide-react";

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  detailsJson: string | null;
  ipAddress: string;
  createdAt: string;
  userName: string;
  userRole: string;
  userEmail: string | null;
}

export default function AdminAuditLogsClient({
  logs,
}: {
  logs: AuditLogItem[];
}) {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const actions = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.action)));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchSearch =
        l.action.toLowerCase().includes(search.toLowerCase()) ||
        l.entityType.toLowerCase().includes(search.toLowerCase()) ||
        l.userName.toLowerCase().includes(search.toLowerCase()) ||
        (l.detailsJson && l.detailsJson.toLowerCase().includes(search.toLowerCase()));

      const matchAction =
        actionFilter === "ALL" || l.action === actionFilter;

      return matchSearch && matchAction;
    });
  }, [logs, search, actionFilter]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Governance Audit Trail</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Application Audit Trail & Telemetry
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Application-level append-only ledger tracking examination scheduling, rule modifications, grade submissions, and result publication events.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Logged Actions: </span>
            <span className="font-bold text-[#8C1D2F] font-mono">{logs.length}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#75837B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, entity, user, details..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F] w-full md:w-64"
          >
            <option value="ALL">All Action Events ({actions.length})</option>
            {actions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No audit records match</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Action Event</th>
                  <th className="py-3 px-4">Entity Type</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Details / Metadata</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-bold text-[#18221D] bg-[#F5F1EA] px-2 py-0.5 rounded border border-[#E8E3DA]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#75837B]">
                      {log.entityType} {log.entityId && `(${log.entityId.slice(0, 8)}...)`}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#18221D]">{log.userName}</p>
                      <span className="text-[10px] text-[#75837B] font-mono">{log.userRole}</span>
                    </td>
                    <td className="py-3.5 px-4 max-w-sm text-[#48544E]">
                      <span className="font-mono text-[11px] line-clamp-2 bg-[#FBF9F5] p-1.5 rounded border border-[#E8E3DA] block">
                        {log.detailsJson || "{}"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#75837B]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
