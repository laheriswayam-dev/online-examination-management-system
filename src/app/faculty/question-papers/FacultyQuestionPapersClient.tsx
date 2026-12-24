"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Search,
  Layers,
  ArrowRight,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from "lucide-react";
import CreateExamModal from "@/components/faculty/CreateExamModal";
import PublishScheduleModal from "@/components/faculty/PublishScheduleModal";
import DeletePaperModal from "@/components/faculty/DeletePaperModal";
import { formatIstScheduleWindow } from "@/lib/schedule-utils";

interface PaperItem {
  id: string;
  title: string;
  description: string | null;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  department?: string;
  semester?: string;
  academicYear?: string;
  enrolledStudentsCount?: number;
  totalQuestions: number;
  totalAttempts: number;
  totalMarks: number;
  passMarks: number;
  durationMinutes: number;
  startWindow: string;
  endWindow: string;
  status: string;
  isResultPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  hasBlueprint: boolean;
}

export default function FacultyQuestionPapersClient({
  papers,
}: {
  papers: PaperItem[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [schedulePaper, setSchedulePaper] = useState<PaperItem | null>(null);
  const [deletePaper, setDeletePaper] = useState<PaperItem | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const visiblePapers = useMemo(
    () => papers.filter((p) => p.status !== "ARCHIVED" || selectedStatus === "ARCHIVED"),
    [papers, selectedStatus]
  );

  const filteredPapers = useMemo(() => {
    return visiblePapers.filter((p) => {
      const matchSearch =
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        p.courseTitle.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        selectedStatus === "ALL" || p.status === selectedStatus;

      return matchSearch && matchStatus;
    });
  }, [visiblePapers, search, selectedStatus]);

  const stats = useMemo(() => {
    const activeSet = papers.filter((p) => p.status !== "ARCHIVED");
    return {
      total: activeSet.length,
      published: activeSet.filter((p) => p.status !== "DRAFT").length,
      drafts: activeSet.filter((p) => p.status === "DRAFT").length,
      scheduled: activeSet.filter((p) => p.status === "SCHEDULED" || p.status === "ACTIVE").length,
    };
  }, [papers]);

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <CheckSquare className="w-4 h-4" />
            <span>Curricular Paper Library</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Question Paper Studio & Blueprints
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Author examination papers, compile blueprint unit weights, schedule candidate windows (Asia/Kolkata IST), and manage paper lifecycle.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <CreateExamModal />
        </div>
      </div>

      {bannerFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            bannerFeedback.type === "success"
              ? "bg-[#1B663E]/10 border-[#1B663E]/25 text-[#1B663E]"
              : "bg-[#8C1D2F]/10 border-[#8C1D2F]/25 text-[#8C1D2F]"
          }`}
        >
          <div className="flex items-center space-x-2">
            {bannerFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{bannerFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerFeedback(null)}
            className="text-[11px] underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
            Total Papers
          </span>
          <p className="text-2xl font-serif font-bold text-[#18221D] mt-1 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#163828]">
            Active / Scheduled
          </span>
          <p className="text-2xl font-serif font-bold text-[#163828] mt-1 tabular-nums">
            {stats.scheduled}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
            Draft Blueprints
          </span>
          <p className="text-2xl font-serif font-bold text-[#75837B] mt-1 tabular-nums">
            {stats.drafts}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B663E]">
            Certified & Published
          </span>
          <p className="text-2xl font-serif font-bold text-[#1B663E] mt-1 tabular-nums">
            {stats.published}
          </p>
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
            placeholder="Search paper title, course code, author..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828] w-full md:w-56"
          >
            <option value="ALL">All Active Publication States</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      </div>

      {/* Papers Grid */}
      {filteredPapers.length === 0 ? (
        <div className="py-16 text-center text-[#75837B] bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
          <CheckSquare className="w-12 h-12 text-[#75837B] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#18221D]">No question papers found</p>
          <p className="text-xs text-[#75837B] mt-1 mb-4">
            Initialize a new question paper blueprint for your course.
          </p>
          <CreateExamModal />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPapers.map((paper) => {
            const scheduleInfo = formatIstScheduleWindow(paper.startWindow, paper.endWindow);

            return (
              <div
                key={paper.id}
                className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                      {paper.courseCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        paper.status === "ACTIVE"
                          ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20"
                          : paper.status === "SCHEDULED"
                          ? "bg-[#163828]/10 text-[#163828] border border-[#163828]/20"
                          : paper.status === "DRAFT"
                          ? "bg-[#75837B]/10 text-[#75837B] border border-[#75837B]/20"
                          : "bg-[#18221D]/10 text-[#18221D] border border-[#18221D]/20"
                      }`}
                    >
                      {paper.status}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-1">
                    {paper.title}
                  </h3>
                  <p className="text-xs text-[#48544E] mt-1 line-clamp-2">
                    {paper.courseTitle}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[#E8E3DA] grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-[#75837B] uppercase block">Questions</span>
                      <span className="font-mono font-bold text-[#18221D]">{paper.totalQuestions}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#75837B] uppercase block">Total Marks</span>
                      <span className="font-mono font-bold text-[#18221D]">{paper.totalMarks}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#75837B] uppercase block">Duration</span>
                      <span className="font-mono font-bold text-[#18221D]">{paper.durationMinutes}m</span>
                    </div>
                  </div>

                  {/* Scheduled Window Display (IST) */}
                  {paper.status !== "DRAFT" && (
                    <div className="mt-3 p-2.5 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] text-[11px] text-[#48544E] space-y-1">
                      <div className="flex items-center space-x-1.5 font-semibold text-[#18221D]">
                        <Calendar className="w-3.5 h-3.5 text-[#163828] flex-shrink-0" />
                        <span>Exam Date: {scheduleInfo.dateLabel}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 font-mono text-[10px] text-[#75837B]">
                        <Clock className="w-3 h-3 text-[#75837B] flex-shrink-0" />
                        <span>
                          Window: {scheduleInfo.startTimeLabel} – {scheduleInfo.endTimeLabel}
                        </span>
                      </div>
                    </div>
                  )}

                  {paper.hasBlueprint && (
                    <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-[#163828] bg-[#EBF3EE] px-2 py-1 rounded">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Blueprint Curriculum Spec Configured</span>
                    </div>
                  )}

                  {paper.status === "DRAFT" && paper.totalQuestions === 0 && (
                    <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-[#B45309] bg-[#B45309]/10 px-2 py-1 rounded border border-[#B45309]/20">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>Add at least 1 question in Studio before publishing</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#E8E3DA] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDeletePaper(paper)}
                    title={`Delete or archive "${paper.title}"`}
                    className="px-2.5 py-1.5 border border-[#8C1D2F]/25 text-[#8C1D2F] hover:bg-[#8C1D2F]/10 rounded text-xs font-medium transition-colors inline-flex items-center space-x-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Paper</span>
                  </button>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    {paper.status === "DRAFT" && (
                      <button
                        type="button"
                        disabled={paper.totalQuestions === 0 || paper.totalMarks <= 0}
                        onClick={() => setSchedulePaper(paper)}
                        title={
                          paper.totalQuestions === 0
                            ? "Add at least one valid question in Studio before publishing"
                            : "Certify and schedule question paper"
                        }
                        className="px-3 py-1.5 bg-[#1B663E] hover:bg-[#163828] text-white rounded text-xs font-semibold shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Publish Paper</span>
                      </button>
                    )}

                    <Link
                      href={`/faculty/exams/${paper.id}`}
                      className="px-3.5 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1.5"
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Scheduling Modal */}
      <PublishScheduleModal
        open={Boolean(schedulePaper)}
        paper={schedulePaper}
        onClose={() => setSchedulePaper(null)}
        onSuccess={(updatedExam) => {
          setSchedulePaper(null);
          const sched = formatIstScheduleWindow(
            updatedExam.startWindow,
            updatedExam.endWindow
          );
          setBannerFeedback({
            type: "success",
            message: `Question paper "${updatedExam.title}" certified and scheduled for ${sched.windowSummary} (${updatedExam.durationMinutes}m attempt duration).`,
          });
          router.refresh();
        }}
      />

      {/* Safe Deletion Modal */}
      <DeletePaperModal
        open={Boolean(deletePaper)}
        paper={deletePaper}
        onClose={() => setDeletePaper(null)}
        onSuccess={(res) => {
          setDeletePaper(null);
          setBannerFeedback({
            type: "success",
            message: res.message,
          });
          router.refresh();
        }}
      />
    </>
  );
}
