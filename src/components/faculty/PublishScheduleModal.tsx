"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, Globe, BookOpen, Users, CheckCircle, AlertCircle, X } from "lucide-react";
import { getIstDateTimeParts } from "@/lib/schedule-utils";

export interface ScheduleModalPaperInfo {
  id: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  department?: string;
  semester?: string;
  academicYear?: string;
  enrolledStudentsCount?: number;
  totalQuestions: number;
  totalMarks: number;
  passMarks: number;
  durationMinutes: number;
  startWindow?: string | Date;
  endWindow?: string | Date;
}

interface PublishScheduleModalProps {
  open: boolean;
  paper: ScheduleModalPaperInfo | null;
  onClose: () => void;
  onSuccess: (updatedExam: any) => void;
}

export default function PublishScheduleModal({
  open,
  paper,
  onClose,
  onSuccess,
}: PublishScheduleModalProps) {
  const [examDate, setExamDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("13:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !paper) return;
    setError(null);
    setDurationMinutes(paper.durationMinutes || 60);

    // Default to tomorrow in Asia/Kolkata IST so a newly opened modal has a clean future schedule,
    // or use paper's existing startWindow if it is already in the future.
    const now = new Date();
    const existingStart = paper.startWindow ? new Date(paper.startWindow) : null;
    const existingEnd = paper.endWindow ? new Date(paper.endWindow) : null;

    if (existingStart && existingStart.getTime() > now.getTime() + 5 * 60_000) {
      const startParts = getIstDateTimeParts(existingStart);
      setExamDate(startParts.date);
      setStartTime(startParts.time);
      if (existingEnd && existingEnd.getTime() > existingStart.getTime()) {
        const endParts = getIstDateTimeParts(existingEnd);
        setEndTime(endParts.date === startParts.date ? endParts.time : "18:00");
      } else {
        setEndTime("18:00");
      }
    } else {
      const tomorrow = new Date(now.getTime() + 24 * 3600_000);
      const tomorrowParts = getIstDateTimeParts(tomorrow);
      setExamDate(tomorrowParts.date);
      setStartTime("10:00");
      setEndTime("13:00");
    }
  }, [open, paper]);

  if (!open || !paper) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!examDate.trim()) {
      setError("Please select a valid examination date.");
      return;
    }
    if (!startTime.trim() || !endTime.trim()) {
      setError("Please provide both availability start time and end time.");
      return;
    }
    if (
      !Number.isFinite(durationMinutes) ||
      !Number.isInteger(Number(durationMinutes)) ||
      durationMinutes < 5 ||
      durationMinutes > 360
    ) {
      setError("Examination duration must be a whole number between 5 and 360 minutes.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/exams/${paper.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
          examDate: examDate.trim(),
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          durationMinutes: Number(durationMinutes),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to publish and schedule examination paper.");
        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      onSuccess(data.exam);
    } catch (err: any) {
      setError(err.message || "Network error while scheduling question paper.");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-lg w-full p-6 shadow-2xl relative my-8">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute top-4 right-4 text-[#75837B] hover:text-[#18221D] p-1 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="border-b border-[#E8E3DA] pb-3 mb-4">
          <div className="inline-flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Examination Publication & Scheduling</span>
          </div>
          <h2 className="font-serif text-xl font-semibold text-[#18221D]">
            Publish & Schedule Question Paper
          </h2>
          <p className="text-xs text-[#75837B] mt-0.5">
            Certify this question paper blueprint and establish its official candidate sitting window.
          </p>
        </div>

        {/* Timezone Banner */}
        <div className="mb-4 p-2.5 rounded-lg bg-[#EBF3EE] border border-[#163828]/20 flex items-center justify-between text-xs text-[#163828]">
          <div className="flex items-center space-x-2">
            <Globe className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">Institutional Schedule Timezone:</span>
          </div>
          <span className="font-mono font-bold">Asia/Kolkata (IST • UTC+05:30)</span>
        </div>

        {/* Read-Only Course & Student Cohort Summary */}
        <div className="mb-4 p-3.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium flex items-center">
              <BookOpen className="w-3.5 h-3.5 mr-1.5 text-[#163828]" />
              Question Paper:
            </span>
            <span className="font-serif font-semibold text-[#18221D] truncate max-w-[260px]">
              {paper.title}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium">Assigned Course (Read-Only):</span>
            <span className="font-mono font-bold text-[#163828]">
              {paper.courseCode} — {paper.courseTitle}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#75837B] font-medium flex items-center">
              <Users className="w-3.5 h-3.5 mr-1.5 text-[#163828]" />
              Eligible Student Cohort (Read-Only):
            </span>
            <span className="font-medium text-[#18221D]">
              Active Enrolled Cohort ({paper.semester || "Autumn 2026"} • {paper.academicYear || "2026-2027"})
              {typeof paper.enrolledStudentsCount === "number"
                ? ` — ${paper.enrolledStudentsCount} Enrolled`
                : ""}
            </span>
          </div>
          <div className="pt-2 border-t border-[#E8E3DA] flex items-center justify-between text-[11px] font-mono text-[#48544E]">
            <span>Questions: {paper.totalQuestions} Items</span>
            <span>Total Marks: {paper.totalMarks} Pts</span>
            <span>Pass Benchmark: {paper.passMarks} Pts</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* 1. Examination Date */}
          <div>
            <label
              htmlFor="schedule-exam-date"
              className="block text-xs font-semibold text-[#48544E] uppercase mb-1"
            >
              1. Examination Date (Asia/Kolkata IST)
            </label>
            <input
              id="schedule-exam-date"
              type="date"
              required
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md font-mono text-xs text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
            />
          </div>

          {/* 2 & 3. Availability Start Time & End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="schedule-start-time"
                className="block text-xs font-semibold text-[#48544E] uppercase mb-1"
              >
                2. Availability Start Time (IST)
              </label>
              <input
                id="schedule-start-time"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md font-mono text-xs text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
              />
              <span className="text-[10px] text-[#75837B] mt-0.5 block">
                Earliest permitted candidate entry
              </span>
            </div>

            <div>
              <label
                htmlFor="schedule-end-time"
                className="block text-xs font-semibold text-[#48544E] uppercase mb-1"
              >
                3. Availability End / Last Start (IST)
              </label>
              <input
                id="schedule-end-time"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md font-mono text-xs text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
              />
              <span className="text-[10px] text-[#75837B] mt-0.5 block">
                Window closes for new attempts
              </span>
            </div>
          </div>

          {/* 4. Attempt Duration in Minutes */}
          <div>
            <label
              htmlFor="schedule-duration-minutes"
              className="block text-xs font-semibold text-[#48544E] uppercase mb-1"
            >
              4. Candidate Attempt Duration (Minutes)
            </label>
            <div className="flex items-center space-x-3">
              <input
                id="schedule-duration-minutes"
                type="number"
                min={5}
                max={360}
                step={1}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-36 px-3 py-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md font-mono text-xs font-bold text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
              />
              <span className="text-[11px] text-[#75837B]">
                Individual server countdown timer once a student starts (5 – 360 mins).
              </span>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-end space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-[#E8E3DA] rounded-md text-xs font-medium text-[#48544E] hover:bg-[#FBF9F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>
                {submitting ? "Certifying & Scheduling..." : "Confirm & Publish Schedule"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
