"use client";

import { Activity } from "lucide-react";

export default function SimulatedProctorBadge() {
  return (
    <div className="inline-flex items-center px-3 py-1 rounded border border-[#163828]/20 bg-[#EBF3EE] text-[#163828] text-xs font-medium tracking-wide">
      <span className="relative flex h-2 w-2 mr-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#163828] opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#163828]"></span>
      </span>
      <Activity className="w-3.5 h-3.5 mr-1.5 opacity-80" />
      <span>SIMULATED PROCTORING DEMONSTRATION</span>
    </div>
  );
}
