"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  HelpCircle,
  Search,
  Filter,
  Plus,
  BookOpen,
  CheckCircle,
  X,
  Eye,
  Trash2,
  Edit2,
  AlertCircle,
  Layers,
  FileText,
} from "lucide-react";
import Link from "next/link";

interface QuestionRecord {
  id: string;
  examId: string;
  examTitle: string;
  examStatus: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  prompt: string;
  type: string;
  optionsJson: string | null;
  correctAnswerJson: string | null;
  acceptedAnswersJson: string | null;
  points: number;
  negativeMarks: number;
  unit: string;
  difficulty: string;
  rubricNotes: string | null;
  orderIndex: number;
  answersCount: number;
  createdAt: string;
}

interface CourseOption {
  id: string;
  code: string;
  title: string;
}

interface ExamOption {
  id: string;
  title: string;
  courseId: string;
  status: string;
}

export default function FacultyQuestionBankClient({
  questions,
  courses,
  exams,
  currentUserId,
}: {
  questions: QuestionRecord[];
  courses: CourseOption[];
  exams: ExamOption[];
  currentUserId: string;
}) {
  const router = useRouter();

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState("ALL");

  // Drawers / Modals
  const [previewQuestion, setPreviewQuestion] = useState<QuestionRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State for creating a Question
  const defaultDraftExamId = useMemo(
    () => exams.find((ex) => ex.status === "DRAFT")?.id || exams[0]?.id || "",
    [exams]
  );
  const [formExamId, setFormExamId] = useState(defaultDraftExamId);
  const [formType, setFormType] = useState<"MCQ" | "MULTI_SELECT" | "TRUE_FALSE" | "SHORT_ANSWER" | "ESSAY">("MCQ");
  const [formPrompt, setFormPrompt] = useState("");
  const [formPoints, setFormPoints] = useState(10);
  const [formUnit, setFormUnit] = useState("Unit 1: Foundations");
  const [formDifficulty, setFormDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [formOptions, setFormOptions] = useState<string[]>(["Option A", "Option B", "Option C", "Option D"]);
  const [formCorrectMcq, setFormCorrectMcq] = useState("Option A");
  const [formMultiSelectAnswers, setFormMultiSelectAnswers] = useState<string[]>(["Option A", "Option B"]);
  const [formTrueFalse, setFormTrueFalse] = useState<"True" | "False">("True");
  const [formShortAnswer, setFormShortAnswer] = useState("");
  const [formRubric, setFormRubric] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSearch =
        q.prompt.toLowerCase().includes(search.toLowerCase()) ||
        q.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        q.unit.toLowerCase().includes(search.toLowerCase());

      const matchCourse =
        selectedCourse === "ALL" || q.courseId === selectedCourse;

      const matchType =
        selectedType === "ALL" || q.type === selectedType;

      const matchDifficulty =
        selectedDifficulty === "ALL" || q.difficulty === selectedDifficulty;

      return matchSearch && matchCourse && matchType && matchDifficulty;
    });
  }, [questions, search, selectedCourse, selectedType, selectedDifficulty]);

  // Aggregate stats
  const stats = useMemo(() => {
    return {
      total: questions.length,
      mcq: questions.filter((q) => q.type === "MCQ").length,
      multiSelect: questions.filter((q) => q.type === "MULTI_SELECT").length,
      trueFalse: questions.filter((q) => q.type === "TRUE_FALSE").length,
      shortAnswer: questions.filter((q) => q.type === "SHORT_ANSWER").length,
      essay: questions.filter((q) => q.type === "ESSAY").length,
    };
  }, [questions]);

  // Handle Question Creation
  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formExamId) {
      setFormError("Please select a target examination paper.");
      return;
    }
    if (!formPrompt.trim()) {
      setFormError("Question prompt cannot be blank.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    let options: string[] | undefined = undefined;
    let correctAnswer: string | string[] | undefined = undefined;
    let acceptedAnswers: string[] | undefined = undefined;

    if (formType === "MCQ") {
      options = formOptions.map((o) => o.trim()).filter(Boolean);
      correctAnswer = formCorrectMcq.trim();
    } else if (formType === "MULTI_SELECT") {
      options = formOptions.map((o) => o.trim()).filter(Boolean);
      correctAnswer = formMultiSelectAnswers.filter((ans) => options!.includes(ans));
    } else if (formType === "TRUE_FALSE") {
      options = ["True", "False"];
      correctAnswer = formTrueFalse;
    } else if (formType === "SHORT_ANSWER") {
      const trimmed = formShortAnswer.trim();
      correctAnswer = trimmed;
      acceptedAnswers = [trimmed];
    }

    try {
      const res = await fetch(`/api/exams/${formExamId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: formPrompt.trim(),
          type: formType,
          points: Number(formPoints),
          negativeMarks: 0,
          unit: formUnit.trim() || "Unit 1",
          difficulty: formDifficulty,
          rubricNotes: formRubric.trim() || undefined,
          options,
          correctAnswer,
          acceptedAnswers,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create question");
      }

      setShowAddModal(false);
      setFormPrompt("");
      setFormShortAnswer("");
      setFormRubric("");
      router.refresh();
    } catch (err: any) {
      setFormError(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Question
  const handleDeleteQuestion = async (q: QuestionRecord) => {
    if (q.answersCount > 0) {
      alert("Cannot delete question: student response attempts have already been submitted.");
      return;
    }
    if (!confirm(`Are you sure you want to delete question "${q.prompt.slice(0, 40)}..."?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/exams/${q.examId}/questions/${q.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete question");
      }
    } catch (e: any) {
      alert("Network error: " + e.message);
    }
  };

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <HelpCircle className="w-4 h-4" />
            <span>Curricular Item Repository</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Question Bank Management
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Centralized repository of validated examination items across course units, taxonomy levels, and question types.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-semibold rounded-md shadow-xs transition-colors cursor-pointer inline-flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create Question</span>
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#75837B]">Total Items</span>
          <p className="text-xl font-serif font-bold text-[#18221D] mt-0.5 tabular-nums">{stats.total}</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#163828]">MCQs</span>
          <p className="text-xl font-serif font-bold text-[#163828] mt-0.5 tabular-nums">{stats.mcq}</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1B663E]">Multi-Select</span>
          <p className="text-xl font-serif font-bold text-[#1B663E] mt-0.5 tabular-nums">{stats.multiSelect}</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-800">True/False</span>
          <p className="text-xl font-serif font-bold text-blue-900 mt-0.5 tabular-nums">{stats.trueFalse}</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">Short Answer</span>
          <p className="text-xl font-serif font-bold text-amber-900 mt-0.5 tabular-nums">{stats.shortAnswer}</p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-3 shadow-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-800">Descriptive Essay</span>
          <p className="text-xl font-serif font-bold text-purple-900 mt-0.5 tabular-nums">{stats.essay}</p>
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
            placeholder="Search prompt, topic, course code..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          >
            <option value="ALL">All Courses ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          >
            <option value="ALL">All Question Types</option>
            <option value="MCQ">MCQ</option>
            <option value="MULTI_SELECT">Multi-Select</option>
            <option value="TRUE_FALSE">True/False</option>
            <option value="SHORT_ANSWER">Short Answer</option>
            <option value="ESSAY">Essay / Descriptive</option>
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="text-xs bg-[#FBF9F5] border border-[#E8E3DA] rounded-md px-3 py-2 text-[#18221D] focus:outline-none focus:ring-2 focus:ring-[#163828]"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>

      {/* Questions Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden">
        {filteredQuestions.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <HelpCircle className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">No questions found</p>
            <p className="text-xs text-[#75837B] mt-1 mb-4">
              Add your first question to build the course question bank.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-[#163828] text-white text-xs font-semibold rounded-md shadow-xs cursor-pointer"
            >
              Add Question
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E3DA] bg-[#FBF9F5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#75837B]">
                  <th className="py-3 px-4">Question Prompt</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Course & Unit</th>
                  <th className="py-3 px-4 text-center">Difficulty</th>
                  <th className="py-3 px-4 text-center">Marks</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA] text-xs">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="hover:bg-[#FBF9F5]/50 transition-colors">
                    <td className="py-3.5 px-4 max-w-md">
                      <p className="font-medium text-[#18221D] line-clamp-2">
                        {q.prompt}
                      </p>
                      <span className="text-[10px] text-[#75837B] font-mono mt-0.5 block">
                        Linked Exam: {q.examTitle}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-[#F5F1EA] text-[#18221D] font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-[#E8E3DA]">
                        {q.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[10px] font-bold text-[#163828] bg-[#EBF3EE] px-1.5 py-0.2 rounded border border-[#163828]/15 mr-1.5">
                        {q.courseCode}
                      </span>
                      <span className="text-[11px] text-[#48544E]">{q.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          q.difficulty === "HARD"
                            ? "bg-red-50 text-red-700"
                            : q.difficulty === "MEDIUM"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-[#18221D]">
                      {q.points} pts
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewQuestion(q)}
                          className="px-2.5 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors cursor-pointer inline-flex items-center space-x-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <Link
                          href={`/faculty/exams/${q.examId}`}
                          className="px-2.5 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#48544E] rounded border border-[#E8E3DA] text-xs font-medium transition-colors cursor-pointer"
                        >
                          Studio
                        </Link>
                        {q.answersCount === 0 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Delete Draft Question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded">
                  {previewQuestion.courseCode}
                </span>
                <span className="text-xs font-bold font-mono text-[#75837B]">
                  {previewQuestion.type}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="text-[#75837B] hover:text-[#18221D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="font-serif text-base font-semibold text-[#18221D]">
                {previewQuestion.prompt}
              </p>

              {previewQuestion.optionsJson && (
                <div className="space-y-1.5 pt-2">
                  <span className="text-[11px] font-semibold text-[#75837B] uppercase tracking-wider block">
                    Options:
                  </span>
                  {JSON.parse(previewQuestion.optionsJson).map((opt: string, i: number) => {
                    const isCorrect =
                      previewQuestion.correctAnswerJson === opt ||
                      (previewQuestion.type === "MULTI_SELECT" &&
                        previewQuestion.correctAnswerJson &&
                        previewQuestion.correctAnswerJson.includes(opt));

                    return (
                      <div
                        key={i}
                        className={`p-2.5 rounded border text-xs flex items-center justify-between ${
                          isCorrect
                            ? "bg-[#EBF3EE] border-[#163828]/30 text-[#163828] font-semibold"
                            : "bg-[#FBF9F5] border-[#E8E3DA] text-[#48544E]"
                        }`}
                      >
                        <span>{opt}</span>
                        {isCorrect && (
                          <span className="text-[10px] font-mono uppercase bg-[#163828] text-white px-1.5 py-0.2 rounded">
                            Correct
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {previewQuestion.type === "SHORT_ANSWER" && previewQuestion.correctAnswerJson && (
                <div className="bg-[#EBF3EE] p-3 rounded border border-[#163828]/20 text-xs">
                  <span className="font-semibold text-[#163828] block">Accepted Key Answer:</span>
                  <span className="font-mono text-[#18221D]">{previewQuestion.correctAnswerJson}</span>
                </div>
              )}

              {previewQuestion.rubricNotes && (
                <div className="bg-[#FBF9F5] p-3 rounded border border-[#E8E3DA] text-xs">
                  <span className="font-semibold text-[#75837B] block">Examiner Rubric / Grading Key:</span>
                  <p className="text-[#48544E] mt-0.5">{previewQuestion.rubricNotes}</p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-[#75837B] pt-2 border-t border-[#E8E3DA] font-mono">
                <span>Unit: {previewQuestion.unit}</span>
                <span>Points: {previewQuestion.points} pts</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="px-4 py-2 bg-[#163828] text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-2xl max-w-xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-[#163828]" />
                <h2 className="font-serif text-lg font-semibold text-[#18221D]">
                  Create Bank Question
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[#75837B] hover:text-[#18221D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-md text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateQuestion} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-[#18221D] block mb-1">
                  Target Examination Paper Blueprint (DRAFT only):
                </label>
                <select
                  value={formExamId}
                  onChange={(e) => setFormExamId(e.target.value)}
                  className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                  required
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id} disabled={ex.status !== "DRAFT"}>
                      {ex.title} ({ex.status !== "DRAFT" ? `${ex.status} — Locked` : ex.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Question Type:
                  </label>
                  <select
                    value={formType}
                    onChange={(e: any) => setFormType(e.target.value)}
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                  >
                    <option value="MCQ">Multiple Choice (Single)</option>
                    <option value="MULTI_SELECT">Multi-Select (Multiple)</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="SHORT_ANSWER">Short Answer (Keyword)</option>
                    <option value="ESSAY">Essay (Descriptive Rubric)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Difficulty Level:
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e: any) => setFormDifficulty(e.target.value)}
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#18221D] block mb-1">
                  Question Prompt / Text:
                </label>
                <textarea
                  value={formPrompt}
                  onChange={(e) => setFormPrompt(e.target.value)}
                  rows={3}
                  placeholder="Enter the complete question prompt..."
                  className="w-full p-2.5 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Points / Marks:
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formPoints}
                    onChange={(e) => setFormPoints(Number(e.target.value))}
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Course Unit / Module:
                  </label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D] focus:ring-2 focus:ring-[#163828]"
                    placeholder="e.g. Unit 2: Consensus"
                  />
                </div>
              </div>

              {/* Type-Specific Options */}
              {formType === "MCQ" && (
                <div className="space-y-2 border-t border-[#E8E3DA] pt-3">
                  <label className="font-semibold text-[#18221D] block">
                    Options & Correct Answer:
                  </label>
                  {formOptions.map((opt, i) => (
                    <div key={i} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name="correctMcq"
                        checked={formCorrectMcq === opt}
                        onChange={() => setFormCorrectMcq(opt)}
                        className="text-[#163828]"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const updated = [...formOptions];
                          updated[i] = e.target.value;
                          setFormOptions(updated);
                          if (formCorrectMcq === opt) setFormCorrectMcq(e.target.value);
                        }}
                        className="flex-1 p-1.5 bg-[#FBF9F5] border border-[#E8E3DA] rounded text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              {formType === "MULTI_SELECT" && (
                <div className="space-y-2 border-t border-[#E8E3DA] pt-3">
                  <label className="font-semibold text-[#18221D] block">
                    Options & Correct Answers (Select all that apply):
                  </label>
                  {formOptions.map((opt, i) => {
                    const isChecked = formMultiSelectAnswers.includes(opt);
                    return (
                      <div key={i} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormMultiSelectAnswers([...formMultiSelectAnswers, opt]);
                            } else {
                              setFormMultiSelectAnswers(
                                formMultiSelectAnswers.filter((a) => a !== opt)
                              );
                            }
                          }}
                          className="text-[#163828] rounded"
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            const updated = [...formOptions];
                            updated[i] = nextVal;
                            setFormOptions(updated);
                            if (isChecked) {
                              setFormMultiSelectAnswers(
                                formMultiSelectAnswers.map((a) => (a === opt ? nextVal : a))
                              );
                            }
                          }}
                          className="flex-1 p-1.5 bg-[#FBF9F5] border border-[#E8E3DA] rounded text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {formType === "TRUE_FALSE" && (
                <div className="space-y-2 border-t border-[#E8E3DA] pt-3">
                  <label className="font-semibold text-[#18221D] block">
                    Correct Option:
                  </label>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-1.5">
                      <input
                        type="radio"
                        checked={formTrueFalse === "True"}
                        onChange={() => setFormTrueFalse("True")}
                      />
                      <span>True</span>
                    </label>
                    <label className="flex items-center space-x-1.5">
                      <input
                        type="radio"
                        checked={formTrueFalse === "False"}
                        onChange={() => setFormTrueFalse("False")}
                      />
                      <span>False</span>
                    </label>
                  </div>
                </div>
              )}

              {formType === "SHORT_ANSWER" && (
                <div className="border-t border-[#E8E3DA] pt-3">
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Acceptable Answer:
                  </label>
                  <input
                    type="text"
                    value={formShortAnswer}
                    onChange={(e) => setFormShortAnswer(e.target.value)}
                    placeholder="Exact keyword/phrase for automatic evaluation"
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D]"
                    required
                  />
                </div>
              )}

              {formType === "ESSAY" && (
                <div className="border-t border-[#E8E3DA] pt-3">
                  <label className="font-semibold text-[#18221D] block mb-1">
                    Descriptive Grading Rubric Notes:
                  </label>
                  <textarea
                    value={formRubric}
                    onChange={(e) => setFormRubric(e.target.value)}
                    rows={2}
                    placeholder="Criteria for manual mark evaluation by faculty..."
                    className="w-full p-2 bg-[#FBF9F5] border border-[#E8E3DA] rounded-md text-[#18221D]"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-[#E8E3DA] text-[#48544E] rounded-md hover:bg-[#FBF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-[#163828] text-white font-semibold rounded-md hover:bg-[#1E4D38] disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save to Question Bank"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
