import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string().email("Please provide a valid institutional email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const RegisterSchema = z.object({
  email: z.string().email("Please provide a valid institutional email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  role: z.enum(["ADMIN", "FACULTY", "STUDENT"]),
  department: z.string().min(2, "Department is required"),
  matriculationNumber: z.string().optional(),
});

export const ExamCreateSchema = z.object({
  courseCode: z.string().min(2, "Course code is required (e.g. CS301)"),
  courseTitle: z.string().min(3, "Course title is required"),
  department: z.string().min(2, "Department is required"),
  title: z.string().min(3, "Exam title is required"),
  description: z.string().optional(),
  durationMinutes: z.coerce.number().min(5, "Minimum duration is 5 minutes").max(360, "Maximum duration is 360 minutes"),
  startWindow: z.string().datetime().or(z.date()),
  endWindow: z.string().datetime().or(z.date()),
  totalMarks: z.coerce.number().positive("Total marks must be positive").default(100),
  passMarks: z.coerce.number().positive("Pass marks must be positive").default(40),
});

export const QuestionCreateSchema = z.object({
  examId: z.string().min(1, "Exam ID is required"),
  prompt: z.string().trim().min(3, "Question prompt is required and cannot be blank"),
  type: z.enum(["MCQ", "MULTI_SELECT", "TRUE_FALSE", "SHORT_ANSWER", "ESSAY"]),
  options: z.array(z.string()).nullable().optional(),
  correctAnswer: z.union([z.string(), z.array(z.string()), z.boolean()]).nullable().optional(),
  acceptedAnswers: z.array(z.string()).nullable().optional(),
  points: z.coerce.number().positive("Marks must be greater than zero"),
  negativeMarks: z.coerce.number().min(0, "Negative marks cannot be negative").default(0),
  unit: z.string().nullable().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  rubricNotes: z.string().nullable().optional(),
  orderIndex: z.coerce.number().default(0),
}).refine((data) => {
  if (data.type === "MCQ") {
    if (!data.options || data.options.length < 2) return false;
    if (!data.correctAnswer || typeof data.correctAnswer !== "string") return false;
    if (!data.options.includes(data.correctAnswer)) return false;
  }
  if (data.type === "MULTI_SELECT") {
    if (!data.options || data.options.length < 2) return false;
    if (!Array.isArray(data.correctAnswer) || data.correctAnswer.length === 0) return false;
  }
  if (data.type === "TRUE_FALSE") {
    if (data.correctAnswer === null || data.correctAnswer === undefined) return false;
  }
  if (data.type === "SHORT_ANSWER") {
    const hasKeyword = (typeof data.correctAnswer === "string" && data.correctAnswer.trim().length > 0) ||
      (Array.isArray(data.acceptedAnswers) && data.acceptedAnswers.some(a => a.trim().length > 0));
    if (!hasKeyword) return false;
  }
  return true;
}, {
  message: "Invalid configuration for the selected question type. Check options and correct answer specifications.",
});

export const QuestionUpdateSchema = z.object({
  prompt: z.string().trim().min(3, "Question prompt is required and cannot be blank").optional(),
  type: z.enum(["MCQ", "MULTI_SELECT", "TRUE_FALSE", "SHORT_ANSWER", "ESSAY"]).optional(),
  options: z.array(z.string()).nullable().optional(),
  correctAnswer: z.union([z.string(), z.array(z.string()), z.boolean()]).nullable().optional(),
  acceptedAnswers: z.array(z.string()).nullable().optional(),
  points: z.coerce.number().positive("Marks must be greater than zero").optional(),
  negativeMarks: z.coerce.number().min(0).optional(),
  unit: z.string().nullable().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  rubricNotes: z.string().nullable().optional(),
  orderIndex: z.coerce.number().optional(),
});

export const RuleUpdateSchema = z.object({
  examRuleId: z.string().cuid(),
  parameterValue: z.string().min(1, "Parameter value is required"),
  changeReason: z.string().min(3, "Audit requires a justification reason for rule modification"),
});

export const AnswerSaveSchema = z.object({
  attemptId: z.string().cuid(),
  questionId: z.string().cuid(),
  responseValue: z.string().nullable().optional(),
});

export const ProctorInterventionSchema = z.object({
  attemptId: z.string().cuid(),
  action: z.enum(["ADD_TIME", "WARN_STUDENT", "TERMINATE_SESSION"]),
  additionalMinutes: z.coerce.number().optional(),
  message: z.string().min(3, "Intervention reason or message is required"),
});

export const ManualEvaluationSchema = z.object({
  attemptId: z.string().cuid(),
  questionEvaluations: z.array(
    z.object({
      questionId: z.string().cuid(),
      awardedPoints: z.coerce.number().min(0, "Points cannot be negative"),
      feedbackText: z.string().optional(),
    })
  ),
  overallFeedback: z.string().optional(),
});
