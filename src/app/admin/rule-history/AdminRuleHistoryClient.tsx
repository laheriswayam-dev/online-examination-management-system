"use client";

import { useState, useMemo } from "react";
import {
  History,
  Search,
  Filter,
  Calendar,
  Sliders,
  ShieldAlert,
  ArrowRight,
  User,
} from "lucide-react";

interface RuleVersionItem {
  id: string;
  version: number;
  parameterValue: string;
  changeReason: string;
  createdAt: string;
  ruleKey: string;
  ruleTitle: string;
  currentValue: string;
  examTitle: string;
  courseCode: string;
  changedByName: string;
  changedByRole: string;
}

export default function AdminRuleHistoryClient({
  versions,
}: {
  versions: RuleVersionItem[];
}) {
  const [search, setSearch] = useState("");

  const filteredVersions = useMemo(() => {
    return versions.filter((v) => {
      return (
        v.ruleKey.toLowerCase().includes(search.toLowerCase()) ||
        v.examTitle.toLowerCase().includes(search.toLowerCase()) ||
        v.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        v.changedByName.toLowerCase().includes(search.toLowerCase()) ||
        v.changeReason.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [versions, search]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#8C1D2F] mb-1">
            <History className="w-4 h-4" />
            <span>Integrity Audit Ledger</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Examination Rule Audit & Version History
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Complete sequential log of rule modifications, parameter alterations, modifier identities, and justification rationales.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
            <span className="text-[#75837B]">Version Entries: </span>
            <span className="font-bold text-[#8C1D2F] font-mono">{versions.length}</span>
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
            placeholder="Search rule key, exam, reason, modifier..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#8C1D2F]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredVersions.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <History className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No rule version history records found</p>
            <p className="text-xs text-[#75837B] mt-1">
              Rule changes performed by faculty or administrators will log here chronologically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Rule Directive & Examination</th>
                  <th className="py-3 px-4 text-center">Version</th>
                  <th className="py-3 px-4 text-center">Parameter Value</th>
                  <th className="py-3 px-4">Change Reason / Rationale</th>
                  <th className="py-3 px-4">Modified By</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredVersions.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#18221D]">
                          {v.ruleKey}
                        </span>
                        <div className="flex items-center space-x-1.5 mt-0.5">
                          <span className="font-mono text-[10px] bg-[#EBF3EE] text-[#163828] px-1.5 py-0.2 rounded">
                            {v.courseCode}
                          </span>
                          <span className="text-[11px] text-[#75837B]">{v.examTitle}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#163828]">
                      v{v.version}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D] bg-[#F5F1EA]/50">
                      {v.parameterValue}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs text-[#48544E]">
                      <span className="line-clamp-2">{v.changeReason}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#18221D]">{v.changedByName}</p>
                      <span className="text-[10px] text-[#75837B] font-mono">{v.changedByRole}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#75837B]">
                      {new Date(v.createdAt).toLocaleString()}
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
