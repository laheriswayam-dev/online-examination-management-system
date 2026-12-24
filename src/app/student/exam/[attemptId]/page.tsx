"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import ExamTimer from "@/components/ExamTimer";
import QuestionPalette from "@/components/QuestionPalette";
import {
  GraduationCap,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
} from "lucide-react";

export default function StudentTestRunnerPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const attemptId = resolvedParams.attemptId;

  const [attemptData, setAttemptData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [flaggedQuestionIds, setFlaggedQuestionIds] = useState<Set<string>>(new Set());
  const [saveStatus, setSaveStatus] = useState<"SAVED" | "SAVING" | "ERROR">("SAVED");
  const [lastSavedTime, setLastSavedTime] = useState<string>("Just now");

  // Telemetry & Tab-switch state
  const [blurWarningNotice, setBlurWarningNotice] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Initial Fetch
  const fetchAttempt = async () => {
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}`);
      if (!res.ok) {
        router.push("/student");
        return;
      }

      const data = await res.json();
      setAttemptData(data);
      setAnswers(data.savedAnswers || {});

      // If already finalized, redirect to results
      if (data.attempt.status === "SUBMITTED" || data.attempt.status === "TIMED_OUT") {
        router.push(`/student/results/${attemptId}`);
        return;
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttempt();
  }, [attemptId]);

  // Periodic Simulated Heartbeat Transmitter
  useEffect(() => {
    if (!attemptData || attemptData.attempt.status !== "IN_PROGRESS") return;

    const heartbeatInterval = setInterval(async () => {
      try {
        await fetch(`/api/student/attempts/${attemptId}/telemetry`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "HEARTBEAT",
            details: {
              activeQuestionIndex: currentIndex + 1,
              latencyMs: Math.floor(Math.random() * 15) + 18,
            },
          }),
        });
      } catch (e) {
        console.error("Heartbeat error:", e);
      }
    }, 15000);

    return () => clearInterval(heartbeatInterval);
  }, [attemptData, attemptId, currentIndex]);

  // Tab switch / Window blur detector (Simulated demonstration)
  useEffect(() => {
    const handleBlur = async () => {
      if (attemptData?.attempt.status !== "IN_PROGRESS") return;

      try {
        const res = await fetch(`/api/student/attempts/${attemptId}/telemetry`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "TAB_SWITCH",
            details: {
              timestamp: new Date().toISOString(),
              activeQuestionIndex: currentIndex + 1,
            },
          }),
        });

        if (res.ok) {
          const report = await res.json();
          const violation = report.violationReport;
          setBlurWarningNotice(
            `Academic integrity notice: Window focus change detected (${violation.tabSwitchCount}/${violation.tabSwitchLimit} allowed limit). [SIMULATED]`
          );
        }
      } catch (e) {
        console.error("Tab switch reporting error:", e);
      }
    };

    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, [attemptData, attemptId, currentIndex]);

  // Keyboard Shortcuts (Web design guidelines)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!attemptData) return;
      const total = attemptData.exam.questions.length;

      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(prev + 1, total - 1));
      } else if (e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        const currentQ = attemptData.exam.questions[currentIndex];
        if (currentQ) toggleFlag(currentQ.id);
      } else if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setShowSubmitModal(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [attemptData, currentIndex]);

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const handleAnswerChange = async (questionId: string, val: string) => {
    // Immediate optimistic local update
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
    setSaveStatus("SAVING");

    try {
      const res = await fetch(`/api/student/attempts/${attemptId}/save-answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          responseValue: val,
        }),
      });

      if (res.ok) {
        setSaveStatus("SAVED");
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      } else {
        setSaveStatus("ERROR");
      }
    } catch {
      setSaveStatus("ERROR");
    }
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}/submit`, {
        method: "POST",
      });

      if (res.ok) {
        router.push(`/student/results/${attemptId}`);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to finalize submission.");
        setSubmitting(false);
      }
    } catch {
      alert("Network error during final submission.");
      setSubmitting(false);
    }
  };

  if (loading || !attemptData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] text-sm text-[#75837B]">
        Initializing Examination Hall Environment…
      </div>
    );
  }

  const { exam, attempt } = attemptData;
  const questions = exam.questions;
  const currentQuestion = questions[currentIndex];
  const questionIds = questions.map((q: any) => q.id);

  let answeredCount = 0;
  questionIds.forEach((id: string) => {
    if (answers[id] && answers[id]!.trim() !== "" && answers[id] !== "[]") answeredCount++;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#18221D] select-none">
      {/* High-Integrity Test Header */}
      <header className="border-b border-[#E8E3DA] bg-[#FFFFFF] sticky top-0 z-40 px-4 sm:px-6 py-3 shadow-[0_1px_2px_rgba(24,34,29,0.03)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-md bg-[#163828] flex items-center justify-center text-[#FBF9F5]">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-xs font-bold text-[#163828] mr-2">
                {exam.course.code}
              </span>
              <span className="font-serif text-sm font-semibold text-[#18221D] hidden sm:inline">
                {exam.title}
              </span>
            </div>
          </div>

          {/* Center: Server-Authoritative Countdown Clock */}
          <ExamTimer
            initialSeconds={attempt.remainingSeconds}
            onTimeout={() => {
              alert("Server clock has expired. Your attempt is being finalized.");
              handleFinalSubmit();
            }}
          />

          {/* Right: Autosave Status & Finish */}
          <div className="flex items-center space-x-3">
            <div className="hidden md:flex items-center text-xs text-[#75837B]">
              <span
                className={`w-2 h-2 rounded-full mr-2 ${
                  saveStatus === "SAVED"
                    ? "bg-[#1B663E]"
                    : saveStatus === "SAVING"
                    ? "bg-[#B45309] animate-pulse"
                    : "bg-[#8C1D2F]"
                }`}
              />
              <span className="font-mono text-[11px]">
                {saveStatus === "SAVED"
                  ? `Saved ${lastSavedTime}`
                  : saveStatus === "SAVING"
                  ? "Syncing…"
                  : "Sync error"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="py-1.5 px-3.5 rounded bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              Submit Examination
            </button>
          </div>
        </div>
      </header>

      {/* Focus integrity warning banner */}
      {blurWarningNotice && (
        <div className="bg-[#B45309]/10 border-b border-[#B45309]/30 px-4 py-2 text-xs text-[#B45309] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{blurWarningNotice}</span>
          </div>
          <button
            onClick={() => setBlurWarningNotice(null)}
            className="text-[11px] font-semibold underline underline-offset-2 ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Examination Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Active Question Workspace (8 cols) */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 sm:p-8 shadow-sm flex-1">
            {/* Question Header */}
            <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-4 mb-6">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-semibold text-[#75837B] uppercase tracking-wider">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EBF3EE] text-[#163828] font-bold">
                  {currentQuestion.points} Points
                </span>
                <span className="text-[11px] font-semibold uppercase text-[#75837B] bg-[#F5F1EA] px-2 py-0.5 rounded">
                  {currentQuestion.type}
                </span>
              </div>

              {/* Flag button */}
              <button
                type="button"
                onClick={() => toggleFlag(currentQuestion.id)}
                className={`inline-flex items-center px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  flaggedQuestionIds.has(currentQuestion.id)
                    ? "bg-[#B45309]/10 border border-[#B45309]/40 text-[#B45309]"
                    : "border border-[#E8E3DA] text-[#75837B] hover:text-[#18221D] hover:bg-[#F5F1EA]"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 mr-1.5" />
                <span>
                  {flaggedQuestionIds.has(currentQuestion.id) ? "Flagged" : "Flag for Review"}
                </span>
              </button>
            </div>

            {/* Prompt Statement (Newsreader Serif) */}
            <div className="font-serif text-lg sm:text-xl font-medium text-[#18221D] leading-relaxed mb-8">
              {currentQuestion.prompt}
            </div>

            {/* Interactive Answer Input Area */}
            <div className="space-y-4">
              {/* Type: MCQ (Single Choice) */}
              {currentQuestion.type === "MCQ" && currentQuestion.optionsJson && (
                <div className="space-y-2.5">
                  {JSON.parse(currentQuestion.optionsJson).map((opt: string, i: number) => {
                    const isSelected = answers[currentQuestion.id] === opt;
                    return (
                      <label
                        key={i}
                        className={`flex items-start p-3.5 rounded-lg border text-sm transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#EBF3EE] border-[#163828] text-[#163828] font-medium ring-1 ring-[#163828]"
                            : "bg-[#FFFFFF] border-[#E8E3DA] text-[#18221D] hover:bg-[#FBF9F5]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`mcq_${currentQuestion.id}`}
                          checked={isSelected}
                          onChange={() => handleAnswerChange(currentQuestion.id, opt)}
                          className="mt-1 mr-3 h-4 w-4 text-[#163828] focus:ring-[#163828]"
                        />
                        <span className="flex-1">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* Type: MULTI_SELECT (Multiple Choices) */}
              {currentQuestion.type === "MULTI_SELECT" && currentQuestion.optionsJson && (
                <div className="space-y-2.5">
                  {JSON.parse(currentQuestion.optionsJson).map((opt: string, i: number) => {
                    let selectedArr: string[] = [];
                    try {
                      selectedArr = JSON.parse(answers[currentQuestion.id] || "[]");
                    } catch {
                      selectedArr = [];
                    }

                    const isChecked = selectedArr.includes(opt);

                    const handleMultiToggle = () => {
                      const next = isChecked
                        ? selectedArr.filter((item) => item !== opt)
                        : [...selectedArr, opt];
                      handleAnswerChange(currentQuestion.id, JSON.stringify(next));
                    };

                    return (
                      <label
                        key={i}
                        className={`flex items-start p-3.5 rounded-lg border text-sm transition-all cursor-pointer ${
                          isChecked
                            ? "bg-[#EBF3EE] border-[#163828] text-[#163828] font-medium ring-1 ring-[#163828]"
                            : "bg-[#FFFFFF] border-[#E8E3DA] text-[#18221D] hover:bg-[#FBF9F5]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={handleMultiToggle}
                          className="mt-1 mr-3 h-4 w-4 rounded text-[#163828] focus:ring-[#163828]"
                        />
                        <span className="flex-1">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* Type: SHORT_ANSWER */}
              {currentQuestion.type === "SHORT_ANSWER" && (
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-2">
                    Enter Exact Keyword / Short Term Response
                  </label>
                  <input
                    type="text"
                    value={answers[currentQuestion.id] || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Type short answer…"
                    className="w-full p-3 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded-lg focus:bg-white focus:border-[#163828] font-mono"
                  />
                </div>
              )}

              {/* Type: ESSAY */}
              {currentQuestion.type === "ESSAY" && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-[#48544E] uppercase">
                      Candidate Essay Response
                    </label>
                    <span className="text-xs text-[#75837B] font-mono">
                      {(answers[currentQuestion.id] || "").split(/\s+/).filter(Boolean).length} words
                    </span>
                  </div>
                  <textarea
                    rows={10}
                    value={answers[currentQuestion.id] || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Compose structured thesis, mathematical derivation, or technical analysis…"
                    className="w-full p-4 text-sm bg-[#FBF9F5] border border-[#E8E3DA] rounded-lg focus:bg-white focus:border-[#163828] leading-relaxed font-sans"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Stepper Navigation Controls */}
          <div className="flex items-center justify-between bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-4 shadow-xs">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
              className="inline-flex items-center px-4 py-2 border border-[#E8E3DA] rounded-md text-xs font-medium text-[#18221D] hover:bg-[#F5F1EA] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span>Previous Question (Alt+P)</span>
            </button>

            <span className="font-mono text-xs text-[#75837B]">
              Item {currentIndex + 1} of {questions.length}
            </span>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                className="inline-flex items-center px-4 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white rounded-md text-xs font-medium transition-colors shadow-sm cursor-pointer"
              >
                <span>Next Question (Alt+N)</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center px-4 py-2 bg-[#1B663E] hover:bg-[#1B663E]/90 text-white rounded-md text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <span>Review & Finalize (Alt+S)</span>
                <Send className="w-4 h-4 ml-1.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Question Palette & Instructions (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <QuestionPalette
            totalQuestions={questions.length}
            currentIndex={currentIndex}
            answers={answers}
            flaggedQuestionIds={flaggedQuestionIds}
            questionIds={questionIds}
            onSelectQuestion={(idx) => setCurrentIndex(idx)}
          />

          {/* Institutional Instructions Pill */}
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg p-5 text-xs space-y-2 text-[#48544E]">
            <h4 className="font-serif font-semibold text-[#18221D]">
              Sitting Guidelines
            </h4>
            <p>• All answers are automatically synchronized to server memory on every keystroke.</p>
            <p>• The clock is server-authoritative; when remaining time hits 00:00, responses are frozen immediately.</p>
            <p>• Avoid navigating away from the examination tab.</p>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-semibold text-[#18221D] mb-2">
              Confirm Examination Submission
            </h3>
            <p className="text-xs text-[#75837B] mb-5">
              Please review your completion status before formally sealing and submitting your paper:
            </p>

            <div className="bg-[#FBF9F5] p-4 rounded-lg border border-[#E8E3DA] space-y-2 text-xs mb-6">
              <div className="flex justify-between">
                <span className="text-[#48544E]">Answered Questions:</span>
                <span className="font-mono font-bold text-[#1B663E]">{answeredCount} of {questions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#48544E]">Unanswered Items:</span>
                <span className="font-mono font-bold text-[#8C1D2F]">{questions.length - answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#48544E]">Flagged for Review:</span>
                <span className="font-mono font-bold text-[#B45309]">{flaggedQuestionIds.size}</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 border border-[#E8E3DA] rounded text-xs font-medium text-[#48544E] hover:bg-[#F5F1EA] cursor-pointer"
              >
                Return to Paper
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="px-4 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Sealing & Evaluating…" : "Confirm Final Submission"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
