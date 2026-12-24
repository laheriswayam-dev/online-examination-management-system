"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  ArrowLeft,
  Plus,
  Activity,
  CheckSquare,
  History,
  Edit2,
  Trash2,
  CheckCircle,
  HelpCircle,
  Lock,
  Check,
  AlertCircle,
  Layers,
  Calendar,
  Clock,
} from "lucide-react";
import BlueprintCoverageTab from "@/components/faculty/BlueprintCoverageTab";
import PublishScheduleModal from "@/components/faculty/PublishScheduleModal";
import DeletePaperModal from "@/components/faculty/DeletePaperModal";
import { formatIstScheduleWindow } from "@/lib/schedule-utils";
import type { SessionUser } from "@/types";

export default function ExamStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const examId = resolvedParams.id;

  const [exam, setExam] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"questions" | "rules" | "blueprint">("questions");

  // Question Creation & Editing State
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionType, setQuestionType] = useState<"MCQ" | "MULTI_SELECT" | "TRUE_FALSE" | "SHORT_ANSWER" | "ESSAY">("MCQ");
  const [questionPoints, setQuestionPoints] = useState(10);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [questionUnit, setQuestionUnit] = useState("Unit 1: Foundations");
  const [questionDifficulty, setQuestionDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");

  // Type-specific state
  const [mcqOptions, setMcqOptions] = useState<string[]>(["Option A", "Option B", "Option C", "Option D"]);
  const [correctMcqAnswer, setCorrectMcqAnswer] = useState("Option A");
  const [multiSelectOptions, setMultiSelectOptions] = useState<string[]>([
    "Option 1",
    "Option 2",
    "Option 3",
    "Option 4",
  ]);
  const [correctMultiAnswers, setCorrectMultiAnswers] = useState<string[]>(["Option 1"]);
  const [trueFalseAnswer, setTrueFalseAnswer] = useState<"True" | "False">("True");
  const [correctShortAnswer, setCorrectShortAnswer] = useState("");
  const [shortAnswerAliases, setShortAnswerAliases] = useState("");
  const [rubricNotes, setRubricNotes] = useState("");

  // Feedback & Network states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPublishingPaper, setIsPublishingPaper] = useState(false);
  const [publishPaperError, setPublishPaperError] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Rule editing state
  const [editingRule, setEditingRule] = useState<any | null>(null);
  const [newRuleValue, setNewRuleValue] = useState("");
  const [ruleChangeReason, setRuleChangeReason] = useState("");
  const [viewHistoryRule, setViewHistoryRule] = useState<any | null>(null);

  const fetchExam = async () => {
    try {
      const authRes = await fetch("/api/auth/me");
      if (authRes.ok) {
        const authData = await authRes.json();
        setCurrentUser(authData.user);
      }

      const res = await fetch(`/api/exams/${examId}`);
      if (!res.ok) {
        router.push("/faculty");
        return;
      }
      const data = await res.json();
      setExam(data.exam);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExam();
  }, [examId]);

  // Auto-dismiss toast after 4s
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQuestionPrompt("");
    setQuestionType("MCQ");
    setQuestionPoints(10);
    setNegativeMarks(0);
    setQuestionUnit("Unit 1: Foundations");
    setQuestionDifficulty("MEDIUM");
    setMcqOptions(["Option A", "Option B", "Option C", "Option D"]);
    setCorrectMcqAnswer("Option A");
    setMultiSelectOptions(["Option 1", "Option 2", "Option 3", "Option 4"]);
    setCorrectMultiAnswers(["Option 1"]);
    setTrueFalseAnswer("True");
    setCorrectShortAnswer("");
    setShortAnswerAliases("");
    setRubricNotes("");
    setFormError(null);
  };

  const openAddQuestionModal = () => {
    resetQuestionForm();
    setShowAddQuestion(true);
  };

  const openEditQuestionModal = (q: any) => {
    setEditingQuestionId(q.id);
    setQuestionPrompt(q.prompt);
    setQuestionType(q.type);
    setQuestionPoints(q.points);
    setNegativeMarks(q.negativeMarks || 0);
    setQuestionUnit(q.unit || "Unit 1: Foundations");
    setQuestionDifficulty(q.difficulty || "MEDIUM");
    setRubricNotes(q.rubricNotes || "");
    setFormError(null);

    if (q.type === "MCQ") {
      try {
        const opts = q.optionsJson ? JSON.parse(q.optionsJson) : ["Option A", "Option B"];
        setMcqOptions(opts);
        const ans = q.correctAnswerJson ? JSON.parse(q.correctAnswerJson) : opts[0];
        setCorrectMcqAnswer(ans);
      } catch {
        setMcqOptions(["Option A", "Option B"]);
        setCorrectMcqAnswer("Option A");
      }
    } else if (q.type === "MULTI_SELECT") {
      try {
        const opts = q.optionsJson ? JSON.parse(q.optionsJson) : ["Option 1", "Option 2"];
        setMultiSelectOptions(opts);
        const ans = q.correctAnswerJson ? JSON.parse(q.correctAnswerJson) : [opts[0]];
        setCorrectMultiAnswers(Array.isArray(ans) ? ans : [ans]);
      } catch {
        setMultiSelectOptions(["Option 1", "Option 2"]);
        setCorrectMultiAnswers(["Option 1"]);
      }
    } else if (q.type === "TRUE_FALSE") {
      try {
        const ans = q.correctAnswerJson ? JSON.parse(q.correctAnswerJson) : "True";
        setTrueFalseAnswer(ans === "False" ? "False" : "True");
      } catch {
        setTrueFalseAnswer("True");
      }
    } else if (q.type === "SHORT_ANSWER") {
      try {
        const ans = q.correctAnswerJson ? JSON.parse(q.correctAnswerJson) : "";
        setCorrectShortAnswer(ans);
        const aliases = q.acceptedAnswersJson ? JSON.parse(q.acceptedAnswersJson) : [];
        setShortAnswerAliases(aliases.filter((a: string) => a !== ans).join(", "));
      } catch {
        setCorrectShortAnswer("");
        setShortAnswerAliases("");
      }
    }

    setShowAddQuestion(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      // Validate prompt
      if (!questionPrompt.trim()) {
        setFormError("Question prompt is required and cannot be blank.");
        setIsSubmitting(false);
        return;
      }

      if (questionPoints <= 0 || isNaN(questionPoints)) {
        setFormError("Marks must be a positive number greater than zero.");
        setIsSubmitting(false);
        return;
      }

      let correctAnswer: any = null;
      let options: string[] | null = null;
      let acceptedAnswers: string[] | null = null;

      if (questionType === "MCQ") {
        const filteredOptions = mcqOptions.map((o) => o.trim()).filter(Boolean);
        if (filteredOptions.length < 2) {
          setFormError("Multiple choice questions require at least 2 non-empty options.");
          setIsSubmitting(false);
          return;
        }
        if (!correctMcqAnswer || !filteredOptions.includes(correctMcqAnswer)) {
          setFormError("Please select a valid correct option for the MCQ.");
          setIsSubmitting(false);
          return;
        }
        options = filteredOptions;
        correctAnswer = correctMcqAnswer;
      } else if (questionType === "MULTI_SELECT") {
        const filteredOptions = multiSelectOptions.map((o) => o.trim()).filter(Boolean);
        if (filteredOptions.length < 2) {
          setFormError("Multi-select questions require at least 2 non-empty options.");
          setIsSubmitting(false);
          return;
        }
        if (correctMultiAnswers.length === 0) {
          setFormError("Please check at least one correct option.");
          setIsSubmitting(false);
          return;
        }
        options = filteredOptions;
        correctAnswer = correctMultiAnswers;
      } else if (questionType === "TRUE_FALSE") {
        options = ["True", "False"];
        correctAnswer = trueFalseAnswer;
      } else if (questionType === "SHORT_ANSWER") {
        if (!correctShortAnswer.trim()) {
          setFormError("Please provide the primary accepted answer keyword.");
          setIsSubmitting(false);
          return;
        }
        correctAnswer = correctShortAnswer.trim();
        const extraAliases = shortAnswerAliases
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean);
        acceptedAnswers = Array.from(new Set([correctAnswer, ...extraAliases]));
      } else if (questionType === "ESSAY") {
        options = null;
        correctAnswer = null;
      }

      const payload = {
        prompt: questionPrompt.trim(),
        type: questionType,
        points: questionPoints,
        negativeMarks,
        unit: questionUnit,
        difficulty: questionDifficulty,
        options,
        correctAnswer,
        acceptedAnswers,
        rubricNotes: rubricNotes.trim() || null,
      };

      const url = editingQuestionId
        ? `/api/exams/${examId}/questions/${editingQuestionId}`
        : `/api/exams/${examId}/questions`;

      const method = editingQuestionId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Failed to save question to examination.");
        setIsSubmitting(false);
        return;
      }

      // Success
      setShowAddQuestion(false);
      resetQuestionForm();
      setToastMessage(
        editingQuestionId
          ? "Question successfully updated."
          : "Question successfully added to question paper!"
      );
      await fetchExam();
    } catch (err) {
      console.error(err);
      setFormError("An unexpected network error occurred while saving the question.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!confirm("Are you sure you want to delete this question? Total marks will be recalculated.")) {
      return;
    }

    try {
      const res = await fetch(`/api/exams/${examId}/questions/${questionId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setToastMessage("Question removed. Question paper total marks updated.");
        await fetchExam();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete question.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error while deleting question.");
    }
  };

  const handleUpdateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;

    try {
      const res = await fetch(`/api/exams/${examId}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examRuleId: editingRule.id,
          parameterValue: newRuleValue,
          changeReason: ruleChangeReason,
        }),
      });

      if (res.ok) {
        setEditingRule(null);
        setNewRuleValue("");
        setRuleChangeReason("");
        setToastMessage("Rule version successfully published.");
        fetchExam();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePublishQuestionPaper = async (targetStatus: "SCHEDULED" | "ACTIVE") => {
    setPublishPaperError(null);
    if ((exam.questions?.length || 0) === 0 || exam.totalMarks <= 0) {
      setPublishPaperError(
        "Cannot publish question paper: At least one valid question must be added before publishing."
      );
      return;
    }

    if (targetStatus === "SCHEDULED") {
      setShowScheduleModal(true);
      return;
    }

    setIsPublishingPaper(true);
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "ACTIVE",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPublishPaperError(data.error || "Failed to publish question paper.");
        return;
      }
      setToastMessage(data.message || `Question paper certified and published (${targetStatus}).`);
      await fetchExam();
    } catch (err: any) {
      setPublishPaperError(err.message || "Network error while publishing question paper.");
    } finally {
      setIsPublishingPaper(false);
    }
  };

  if (loading || !exam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] text-sm text-[#75837B]">
        Loading Examination Studio…
      </div>
    );
  }

  const isLocked = exam.status !== "DRAFT" || exam.isResultPublished || (exam.attempts && exam.attempts.length > 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed top-20 right-8 z-50 bg-[#163828] text-white px-4 py-3 rounded-lg shadow-xl text-xs font-medium flex items-center space-x-2 animate-in fade-in slide-in-from-top-4">
            <CheckCircle className="w-4 h-4 text-[#85E0A3]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/faculty"
            className="inline-flex items-center text-xs font-medium text-[#75837B] hover:text-[#18221D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Faculty Overview
          </Link>

          <div className="flex items-center space-x-3">
            <Link
              href={`/faculty/exams/${exam.id}/proctor`}
              className="inline-flex items-center px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-[#48544E] text-xs font-medium transition-colors"
            >
              <Activity className="w-3.5 h-3.5 mr-1.5 text-[#163828]" />
              Live Telemetry Console
            </Link>
            <Link
              href={`/faculty/exams/${exam.id}/evaluate`}
              className="inline-flex items-center px-3 py-1.5 rounded-md border border-[#E8E3DA] bg-[#FFFFFF] hover:bg-[#F5F1EA] text-[#48544E] text-xs font-medium transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-[#163828]" />
              Evaluation Desk
            </Link>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center px-3 py-1.5 rounded-md border border-[#8C1D2F]/30 bg-[#FFFFFF] hover:bg-[#8C1D2F]/10 text-[#8C1D2F] text-xs font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Delete Paper
            </button>
          </div>
        </div>

        {/* Exam Title & Status Banner */}
        <div className="p-6 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2.5 mb-1.5">
                <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                  {exam.course?.code || "COURSE"}
                </span>
                <span className="text-xs text-[#75837B] font-medium">
                  {exam.course?.title}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    exam.status === "ACTIVE"
                      ? "bg-[#1B663E]/10 text-[#1B663E] border border-[#1B663E]/20 animate-pulse"
                      : exam.status === "DRAFT"
                      ? "bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20"
                      : "bg-[#75837B]/10 text-[#75837B]"
                  }`}
                >
                  {exam.status}
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18221D]">
                {exam.title}
              </h1>
              {exam.description && (
                <p className="text-xs text-[#75837B] mt-1 max-w-3xl">
                  {exam.description}
                </p>
              )}
            </div>

            {/* Metrics Chips */}
            <div className="flex items-center space-x-3 text-xs bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA]">
              <div className="text-center px-3 border-r border-[#E8E3DA]">
                <span className="text-[#75837B] block text-[10px] uppercase font-semibold">Total Points</span>
                <span className="font-mono text-base font-bold text-[#163828] tabular-nums">
                  {exam.totalMarks}
                </span>
              </div>
              <div className="text-center px-3 border-r border-[#E8E3DA]">
                <span className="text-[#75837B] block text-[10px] uppercase font-semibold">Pass Benchmark</span>
                <span className="font-mono text-base font-bold text-[#18221D] tabular-nums">
                  {exam.passMarks}
                </span>
              </div>
              <div className="text-center px-3 border-r border-[#E8E3DA]">
                <span className="text-[#75837B] block text-[10px] uppercase font-semibold">Questions</span>
                <span className="font-mono text-base font-bold text-[#18221D] tabular-nums">
                  {exam.questions?.length || 0}
                </span>
              </div>
              <div className="text-center px-3">
                <span className="text-[#75837B] block text-[10px] uppercase font-semibold">Duration</span>
                <span className="font-mono text-base font-bold text-[#18221D] tabular-nums">
                  {exam.durationMinutes}m
                </span>
              </div>
            </div>
          </div>

          {/* Official Scheduled Examination Window Banner (Asia/Kolkata IST) */}
          {exam.startWindow && exam.endWindow && (
            <div className="mt-4 p-3 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3 text-[#18221D]">
                <span className="inline-flex items-center font-semibold text-[#163828]">
                  <Calendar className="w-3.5 h-3.5 mr-1.5" />
                  Scheduled Date:{" "}
                  <span className="font-mono ml-1">
                    {formatIstScheduleWindow(exam.startWindow, exam.endWindow).dateLabel}
                  </span>
                </span>
                <span className="text-[#E8E3DA]">•</span>
                <span className="inline-flex items-center text-[#48544E]">
                  <Clock className="w-3.5 h-3.5 mr-1.5 text-[#163828]" />
                  Availability Window:{" "}
                  <span className="font-mono font-semibold text-[#18221D] ml-1">
                    {formatIstScheduleWindow(exam.startWindow, exam.endWindow).startTimeLabel} –{" "}
                    {formatIstScheduleWindow(exam.startWindow, exam.endWindow).endTimeLabel}
                  </span>
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#75837B]">
                Attempt Duration: {exam.durationMinutes} Minutes • Timezone: Asia/Kolkata (IST)
              </span>
            </div>
          )}

          {/* Lock state notice */}
          {isLocked && (
            <div className="mt-4 p-2.5 rounded bg-[#F5F1EA] border border-[#E8E3DA] flex items-center space-x-2 text-xs text-[#75837B]">
              <Lock className="w-4 h-4 text-[#75837B] flex-shrink-0" />
              <span>
                Examination question paper is locked for integrity ({exam.status} status with historical attempt records). To author or edit questions, use the Faculty Draft examination.
              </span>
            </div>
          )}

          {/* Question Paper Publication Control Bar for DRAFT papers */}
          {exam.status === "DRAFT" && (
            <div className="mt-4 p-4 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309] bg-[#B45309]/10 px-2 py-0.5 rounded border border-[#B45309]/20">
                    Draft Blueprint — Not Published
                  </span>
                  <span className="text-xs text-[#48544E] font-medium">
                    {(exam.questions?.length || 0) === 0
                      ? "Add at least one valid question before publishing this question paper."
                      : `Ready for certification (${exam.questions.length} question${exam.questions.length === 1 ? "" : "s"}, ${exam.totalMarks} total points).`}
                  </span>
                </div>
                {publishPaperError && (
                  <p className="text-xs text-[#A32828] font-medium flex items-center space-x-1.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{publishPaperError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2.5 flex-shrink-0">
                <button
                  type="button"
                  disabled={isPublishingPaper || (exam.questions?.length || 0) === 0 || exam.totalMarks <= 0}
                  onClick={() => handlePublishQuestionPaper("SCHEDULED")}
                  title={
                    (exam.questions?.length || 0) === 0
                      ? "Add at least one valid question before publishing"
                      : "Certify and schedule question paper for examination window"
                  }
                  className="px-3.5 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white rounded-md text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{isPublishingPaper ? "Publishing..." : "Publish & Schedule Paper"}</span>
                </button>
                <button
                  type="button"
                  disabled={isPublishingPaper || (exam.questions?.length || 0) === 0 || exam.totalMarks <= 0}
                  onClick={() => handlePublishQuestionPaper("ACTIVE")}
                  title={
                    (exam.questions?.length || 0) === 0
                      ? "Add at least one valid question before activating"
                      : "Certify and open question paper immediately for live student attempts"
                  }
                  className="px-3.5 py-2 bg-[#1B663E] hover:bg-[#163828] text-white rounded-md text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{isPublishingPaper ? "Activating..." : "Publish & Activate Now"}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tab Controls */}
        <div className="flex border-b border-[#E8E3DA] space-x-8">
          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`pb-3 text-sm font-serif font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "questions"
                ? "border-[#163828] text-[#163828]"
                : "border-transparent text-[#75837B] hover:text-[#18221D]"
            }`}
          >
            Question Paper Builder ({exam.questions?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rules")}
            className={`pb-3 text-sm font-serif font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "rules"
                ? "border-[#163828] text-[#163828]"
                : "border-transparent text-[#75837B] hover:text-[#18221D]"
            }`}
          >
            Dynamic Rule Engine & Version History ({exam.rules?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("blueprint")}
            className={`pb-3 text-sm font-serif font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "blueprint"
                ? "border-[#163828] text-[#163828]"
                : "border-transparent text-[#75837B] hover:text-[#18221D]"
            }`}
          >
            Curricular Blueprint
          </button>
        </div>

        {/* Tab 1: Question Paper Builder */}
        {activeTab === "questions" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                  Examination Questions
                </h2>
                <p className="text-xs text-[#75837B]">
                  Objective items (MCQ, Multi-select, True/False, Short Answer) are auto-graded. Essay items route to the Faculty Evaluation Desk.
                </p>
              </div>

              {!isLocked ? (
                <button
                  type="button"
                  onClick={openAddQuestionModal}
                  className="inline-flex items-center px-3.5 py-1.5 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Add Question
                </button>
              ) : (
                <span className="text-xs text-[#75837B] flex items-center space-x-1 font-mono">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Paper Finalized</span>
                </span>
              )}
            </div>

            {exam.questions?.length === 0 ? (
              <div className="p-12 text-center bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl">
                <HelpCircle className="w-10 h-10 text-[#75837B] mx-auto mb-3" />
                <h3 className="font-serif font-medium text-[#18221D]">No Questions Added</h3>
                <p className="text-xs text-[#75837B] mt-1 mb-4">
                  Add multiple choice, multi-select, true/false, short answer, or rubric-evaluated essay questions.
                </p>
                {!isLocked && (
                  <button
                    onClick={openAddQuestionModal}
                    className="px-3.5 py-1.5 rounded bg-[#163828] text-white text-xs font-medium cursor-pointer"
                  >
                    Add First Question
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {exam.questions.map((q: any, idx: number) => (
                  <div
                    key={q.id}
                    className="p-5 rounded-lg border border-[#E8E3DA] bg-[#FFFFFF] shadow-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2 mb-2 flex-wrap gap-y-1">
                        <span className="w-6 h-6 rounded bg-[#F5F1EA] text-[#18221D] font-mono text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider bg-[#EBF3EE] text-[#163828] px-2 py-0.5 rounded">
                          {q.type}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#18221D] bg-[#FBF9F5] border border-[#E8E3DA] px-2 py-0.5 rounded">
                          {q.points} Points
                        </span>
                        {q.unit && (
                          <span className="text-[11px] text-[#75837B] bg-[#F5F1EA] px-2 py-0.5 rounded">
                            {q.unit}
                          </span>
                        )}
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded uppercase ${
                          q.difficulty === "HARD"
                            ? "bg-[#8C1D2F]/10 text-[#8C1D2F]"
                            : q.difficulty === "MEDIUM"
                            ? "bg-[#B45309]/10 text-[#B45309]"
                            : "bg-[#1B663E]/10 text-[#1B663E]"
                        }`}>
                          {q.difficulty}
                        </span>
                      </div>

                      {/* Actions for draft exam */}
                      {!isLocked && (
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditQuestionModal(q)}
                            className="p-1 text-[#75837B] hover:text-[#18221D] rounded hover:bg-[#F5F1EA] transition-colors cursor-pointer"
                            title="Edit Question"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1 text-[#8C1D2F] hover:bg-[#8C1D2F]/10 rounded transition-colors cursor-pointer"
                            title="Delete Question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-[#18221D] font-medium leading-relaxed my-2">
                      {q.prompt}
                    </p>

                    {/* Options Preview for MCQ / Multi-select / True-False */}
                    {q.optionsJson && (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {JSON.parse(q.optionsJson).map((opt: string, i: number) => {
                          let isCorrect = false;
                          if (q.correctAnswerJson) {
                            try {
                              const ans = JSON.parse(q.correctAnswerJson);
                              if (Array.isArray(ans)) isCorrect = ans.includes(opt);
                              else isCorrect = ans === opt;
                            } catch {
                              isCorrect = q.correctAnswerJson === opt;
                            }
                          }

                          return (
                            <div
                              key={i}
                              className={`p-2 rounded border text-xs flex items-center justify-between ${
                                isCorrect
                                  ? "bg-[#1B663E]/10 border-[#1B663E]/30 text-[#1B663E] font-medium"
                                  : "bg-[#FBF9F5] border-[#E8E3DA] text-[#48544E]"
                              }`}
                            >
                              <span>{opt}</span>
                              {isCorrect && (
                                <CheckCircle className="w-3.5 h-3.5 text-[#1B663E] flex-shrink-0 ml-2" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Short Answer Preview */}
                    {q.type === "SHORT_ANSWER" && q.correctAnswerJson && (
                      <div className="mt-3 p-2.5 rounded bg-[#FBF9F5] border border-[#E8E3DA] text-xs text-[#48544E]">
                        <span className="font-semibold text-[#18221D]">Accepted Keyword Answer: </span>
                        <span className="font-mono text-[#163828] font-bold">
                          {(() => {
                            try {
                              return JSON.parse(q.correctAnswerJson);
                            } catch {
                              return q.correctAnswerJson;
                            }
                          })()}
                        </span>
                        {q.acceptedAnswersJson && (
                          <div className="mt-1 text-[11px] text-[#75837B]">
                            <span>Accepted Variants: </span>
                            {JSON.parse(q.acceptedAnswersJson).join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Essay Rubric Preview */}
                    {q.rubricNotes && (
                      <div className="mt-3 p-2.5 rounded bg-[#FBF9F5] border border-[#E8E3DA] text-xs text-[#48544E]">
                        <span className="font-semibold text-[#18221D] block mb-0.5">
                          Rubric Evaluation Criteria:
                        </span>
                        {q.rubricNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Dynamic Rule Engine & Version History */}
        {activeTab === "rules" && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                Dynamic Examination Rules Engine
              </h2>
              <p className="text-xs text-[#75837B]">
                Every rule parameter change is verified, logged, and incremented in an immutable audit version history.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exam.rules.map((rule: any) => (
                <div
                  key={rule.id}
                  className="p-5 rounded-lg border border-[#E8E3DA] bg-[#FFFFFF] shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-semibold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                        {rule.ruleKey}
                      </span>
                      <span className="text-[11px] font-mono text-[#75837B] bg-[#F5F1EA] px-2 py-0.5 rounded border border-[#E8E3DA]">
                        Version {rule.version}
                      </span>
                    </div>

                    <h3 className="font-serif text-sm font-semibold text-[#18221D] mb-1">
                      {rule.title}
                    </h3>
                    <p className="text-xs text-[#48544E] mb-3 leading-relaxed">
                      {rule.description}
                    </p>

                    <div className="bg-[#FBF9F5] p-2.5 rounded border border-[#E8E3DA] flex items-center justify-between text-xs">
                      <span className="text-[#75837B]">Enforced Setting:</span>
                      <span className="font-mono font-bold text-[#18221D]">
                        {rule.parameterValue}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E8E3DA] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRule(rule);
                        setNewRuleValue(rule.parameterValue);
                      }}
                      className="inline-flex items-center text-xs font-semibold text-[#163828] hover:text-[#1E4D38] cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5 mr-1" />
                      Modify Parameter
                    </button>

                    <button
                      type="button"
                      onClick={() => setViewHistoryRule(rule)}
                      className="inline-flex items-center text-xs text-[#75837B] hover:text-[#18221D] cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 mr-1" />
                      View History ({rule.versions?.length || 1})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Curricular Blueprint & Syllabus Balance */}
        {activeTab === "blueprint" && (
          <BlueprintCoverageTab examId={exam.id} examTotalMarks={exam.totalMarks} />
        )}

        {/* Modal: Add or Edit Question */}
        {showAddQuestion && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-xl w-full p-6 shadow-2xl relative my-8">
              <h3 className="font-serif text-lg font-semibold text-[#18221D] mb-2 border-b border-[#E8E3DA] pb-2">
                {editingQuestionId ? "Edit Examination Question" : "Add Examination Question"}
              </h3>

              {formError && (
                <div className="mb-4 p-3 rounded-lg bg-[#8C1D2F]/10 border border-[#8C1D2F]/30 text-[#8C1D2F] text-xs flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSaveQuestion} className="space-y-4">
                {/* Type & Points */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Question Type
                    </label>
                    <select
                      value={questionType}
                      onChange={(e: any) => {
                        setQuestionType(e.target.value);
                        setFormError(null);
                      }}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded font-medium"
                    >
                      <option value="MCQ">Multiple Choice (Single Correct)</option>
                      <option value="MULTI_SELECT">Multi-Select (Multiple Correct)</option>
                      <option value="TRUE_FALSE">True / False</option>
                      <option value="SHORT_ANSWER">Short Answer (Keyword Match)</option>
                      <option value="ESSAY">Long Essay (Rubric Evaluated)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Awardable Points
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      required
                      value={questionPoints}
                      onChange={(e) => setQuestionPoints(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded font-mono"
                    />
                  </div>
                </div>

                {/* Unit & Difficulty */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Syllabus Unit
                    </label>
                    <input
                      type="text"
                      required
                      value={questionUnit}
                      onChange={(e) => setQuestionUnit(e.target.value)}
                      placeholder="e.g. Unit 1: Consensus Protocols"
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Difficulty Level
                    </label>
                    <select
                      value={questionDifficulty}
                      onChange={(e: any) => setQuestionDifficulty(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>
                </div>

                {/* Prompt */}
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Question Prompt / Statement
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={questionPrompt}
                    onChange={(e) => setQuestionPrompt(e.target.value)}
                    placeholder="Provide the academic question prompt..."
                    className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                  />
                </div>

                {/* MCQ Options */}
                {questionType === "MCQ" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-[#48544E] uppercase">
                        Multiple Choice Options (Select Radio for Correct Key)
                      </label>
                      <button
                        type="button"
                        onClick={() => setMcqOptions([...mcqOptions, `Option ${String.fromCharCode(65 + mcqOptions.length)}`])}
                        className="text-[11px] text-[#163828] hover:underline font-semibold cursor-pointer"
                      >
                        + Add Option
                      </button>
                    </div>
                    {mcqOptions.map((opt, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <input
                          type="radio"
                          name="correctMcqAnswer"
                          checked={correctMcqAnswer === opt}
                          onChange={() => setCorrectMcqAnswer(opt)}
                          className="cursor-pointer text-[#163828]"
                        />
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => {
                            const updated = [...mcqOptions];
                            const oldVal = updated[i];
                            updated[i] = e.target.value;
                            if (correctMcqAnswer === oldVal) {
                              setCorrectMcqAnswer(e.target.value);
                            }
                            setMcqOptions(updated);
                          }}
                          className="flex-1 px-2.5 py-1 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                        />
                        {mcqOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = mcqOptions.filter((_, idx) => idx !== i);
                              setMcqOptions(updated);
                              if (correctMcqAnswer === opt && updated.length > 0) {
                                setCorrectMcqAnswer(updated[0]);
                              }
                            }}
                            className="text-[#8C1D2F] hover:bg-[#8C1D2F]/10 p-1 rounded text-xs cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Multi-Select Options */}
                {questionType === "MULTI_SELECT" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-[#48544E] uppercase">
                        Multi-Select Options (Check all correct keys)
                      </label>
                      <button
                        type="button"
                        onClick={() => setMultiSelectOptions([...multiSelectOptions, `Option ${multiSelectOptions.length + 1}`])}
                        className="text-[11px] text-[#163828] hover:underline font-semibold cursor-pointer"
                      >
                        + Add Option
                      </button>
                    </div>
                    {multiSelectOptions.map((opt, i) => {
                      const isChecked = correctMultiAnswers.includes(opt);
                      return (
                        <div key={i} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setCorrectMultiAnswers([...correctMultiAnswers, opt]);
                              } else {
                                setCorrectMultiAnswers(correctMultiAnswers.filter((a) => a !== opt));
                              }
                            }}
                            className="cursor-pointer text-[#163828] rounded"
                          />
                          <input
                            type="text"
                            required
                            value={opt}
                            onChange={(e) => {
                              const updated = [...multiSelectOptions];
                              const oldVal = updated[i];
                              updated[i] = e.target.value;
                              setCorrectMultiAnswers(
                                correctMultiAnswers.map((a) => (a === oldVal ? e.target.value : a))
                              );
                              setMultiSelectOptions(updated);
                            }}
                            className="flex-1 px-2.5 py-1 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                          />
                          {multiSelectOptions.length > 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = multiSelectOptions.filter((_, idx) => idx !== i);
                                setMultiSelectOptions(updated);
                                setCorrectMultiAnswers(correctMultiAnswers.filter((a) => a !== opt));
                              }}
                              className="text-[#8C1D2F] hover:bg-[#8C1D2F]/10 p-1 rounded text-xs cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* True / False Selection */}
                {questionType === "TRUE_FALSE" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#48544E] uppercase">
                      Correct Truth Value
                    </label>
                    <div className="flex items-center space-x-6 bg-[#FBF9F5] p-3 rounded border border-[#E8E3DA]">
                      <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                        <input
                          type="radio"
                          name="trueFalseVal"
                          checked={trueFalseAnswer === "True"}
                          onChange={() => setTrueFalseAnswer("True")}
                          className="cursor-pointer"
                        />
                        <span>True</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer">
                        <input
                          type="radio"
                          name="trueFalseVal"
                          checked={trueFalseAnswer === "False"}
                          onChange={() => setTrueFalseAnswer("False")}
                          className="cursor-pointer"
                        />
                        <span>False</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Short Answer */}
                {questionType === "SHORT_ANSWER" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                        Primary Accepted Keyword Answer
                      </label>
                      <input
                        type="text"
                        required
                        value={correctShortAnswer}
                        onChange={(e) => setCorrectShortAnswer(e.target.value)}
                        placeholder="e.g. Consistency"
                        className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                        Alternative Accepted Keywords (Optional, comma-separated)
                      </label>
                      <input
                        type="text"
                        value={shortAnswerAliases}
                        onChange={(e) => setShortAnswerAliases(e.target.value)}
                        placeholder="e.g. Linearizability, Serializable, Strong Consistency"
                        className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                      />
                    </div>
                  </div>
                )}

                {/* Essay Rubric */}
                {questionType === "ESSAY" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                      Faculty Rubric & Grading Criteria
                    </label>
                    <textarea
                      rows={3}
                      value={rubricNotes}
                      onChange={(e) => setRubricNotes(e.target.value)}
                      placeholder="Outline criteria (e.g. Technical depth [5pts], Mathematical rigor [5pts])..."
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddQuestion(false)}
                    disabled={isSubmitting}
                    className="px-3 py-1.5 border border-[#E8E3DA] rounded text-xs text-[#75837B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-1.5 bg-[#163828] hover:bg-[#1E4D38] text-white rounded text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting
                      ? "Saving to SQLite..."
                      : editingQuestionId
                      ? "Update Question"
                      : "Save to Question Paper"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Edit Rule with Version Increment */}
        {editingRule && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-md w-full p-6 shadow-2xl">
              <h3 className="font-serif text-lg font-semibold text-[#18221D] mb-1">
                Modify Rule: {editingRule.title}
              </h3>
              <p className="text-xs text-[#75837B] mb-4">
                Will increment to <span className="font-mono font-bold text-[#163828]">Version {editingRule.version + 1}</span> with audit trail.
              </p>

              <form onSubmit={handleUpdateRule} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    New Parameter Value
                  </label>
                  <input
                    type="text"
                    required
                    value={newRuleValue}
                    onChange={(e) => setNewRuleValue(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#48544E] uppercase mb-1">
                    Justification Reason (Mandatory Audit Requirement)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={ruleChangeReason}
                    onChange={(e) => setRuleChangeReason(e.target.value)}
                    placeholder="Provide justification reason (e.g. Approved by Academic Board for enhanced exam security)..."
                    className="w-full px-3 py-1.5 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded"
                  />
                </div>

                <div className="pt-3 border-t border-[#E8E3DA] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditingRule(null)}
                    className="px-3 py-1.5 border border-[#E8E3DA] rounded text-xs text-[#75837B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#163828] text-white rounded text-xs font-medium cursor-pointer"
                  >
                    Publish Rule Version
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: View Rule Version History */}
        {viewHistoryRule && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl max-w-lg w-full p-6 shadow-2xl max-h-[80vh] flex flex-col">
              <div className="border-b border-[#E8E3DA] pb-3 mb-4">
                <h3 className="font-serif text-lg font-semibold text-[#18221D]">
                  Rule Audit History: {viewHistoryRule.title}
                </h3>
                <span className="font-mono text-xs text-[#75837B]">
                  Key: {viewHistoryRule.ruleKey}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {viewHistoryRule.versions?.map((v: any) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded border border-[#E8E3DA] bg-[#FBF9F5] text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-[#163828]">
                        Version {v.version} (Value: {v.parameterValue})
                      </span>
                      <span className="text-[10px] text-[#75837B] tabular-nums">
                        {new Date(v.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#48544E] mt-1 font-medium italic">
                      "{v.changeReason}"
                    </p>
                    <p className="text-[10px] text-[#75837B] mt-2">
                      Author: {v.changedByUser?.fullName || "System Administrator"} ({v.changedByUser?.role || "SYSTEM"})
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E8E3DA] flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewHistoryRule(null)}
                  className="px-4 py-1.5 bg-[#163828] text-white rounded text-xs font-medium cursor-pointer"
                >
                  Close History
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Publish & Schedule Question Paper */}
        <PublishScheduleModal
          open={showScheduleModal}
          paper={
            exam
              ? {
                  id: exam.id,
                  title: exam.title,
                  courseCode: exam.course?.code || "COURSE",
                  courseTitle: exam.course?.title || "",
                  department: exam.course?.department,
                  semester: exam.course?.semester,
                  academicYear: exam.course?.academicYear,
                  totalQuestions: exam.questions?.length || 0,
                  totalMarks: exam.totalMarks,
                  passMarks: exam.passMarks,
                  durationMinutes: exam.durationMinutes,
                  startWindow: exam.startWindow,
                  endWindow: exam.endWindow,
                }
              : null
          }
          onClose={() => setShowScheduleModal(false)}
          onSuccess={async (updatedExam) => {
            setShowScheduleModal(false);
            const sched = formatIstScheduleWindow(
              updatedExam.startWindow,
              updatedExam.endWindow
            );
            setToastMessage(
              `Question paper certified and scheduled for ${sched.windowSummary} (${updatedExam.durationMinutes}m duration).`
            );
            await fetchExam();
          }}
        />

        {/* Modal: Delete or Archive Question Paper */}
        <DeletePaperModal
          open={showDeleteModal}
          paper={
            exam
              ? {
                  id: exam.id,
                  title: exam.title,
                  courseCode: exam.course?.code || "COURSE",
                  courseTitle: exam.course?.title || "",
                  status: exam.status,
                  totalQuestions: exam.questions?.length || 0,
                  totalAttempts: exam.attempts?.length || 0,
                  isResultPublished: exam.isResultPublished,
                }
              : null
          }
          onClose={() => setShowDeleteModal(false)}
          onSuccess={(res) => {
            setShowDeleteModal(false);
            if (res.deleted) {
              router.push("/faculty/question-papers");
              router.refresh();
            } else {
              setToastMessage(res.message);
              fetchExam();
            }
          }}
        />
      </main>
    </div>
  );
}
