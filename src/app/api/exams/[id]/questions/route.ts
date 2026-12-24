import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { QuestionCreateSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id: examId } = await params;

    if (user.role === "STUDENT") {
      return NextResponse.json(
        {
          error:
            "Forbidden: Direct access to question paper repository is prohibited. Start an authorized examination sitting to receive questions.",
        },
        { status: 403 }
      );
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { id: true, courseId: true },
    });

    if (!exam) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }

    if (user.role === "FACULTY") {
      const assignment = await prisma.facultyCourseAssignment.findUnique({
        where: {
          courseId_facultyId: {
            courseId: exam.courseId,
            facultyId: user.id,
          },
        },
      });
      if (!assignment) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to instruct this course." },
          { status: 403 }
        );
      }
    }

    const questions = await prisma.question.findMany({
      where: { examId },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        examId: true,
        prompt: true,
        type: true,
        optionsJson: true,
        points: true,
        negativeMarks: true,
        unit: true,
        difficulty: true,
        orderIndex: true,
        // Hide answer keys and rubric notes from students
        ...(user.role === "FACULTY" || user.role === "ADMIN"
          ? { correctAnswerJson: true, rubricNotes: true, acceptedAnswersJson: true }
          : {}),
      },
    });

    return NextResponse.json({ success: true, questions });
  } catch (error) {
    console.error("GET /api/exams/[id]/questions error:", error);
    return NextResponse.json({ error: "Failed to fetch exam questions." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { id: examId } = await params;

    // 1. Fetch exam to verify existence, course assignment and draft status
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: true,
        attempts: { select: { id: true } },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }

    // 2. Authorization check: Faculty can only add questions to assigned courses
    if (user.role === "FACULTY") {
      const assignment = await prisma.facultyCourseAssignment.findUnique({
        where: {
          courseId_facultyId: {
            courseId: exam.courseId,
            facultyId: user.id,
          },
        },
      });

      if (!assignment) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to instruct the course for this examination." },
          { status: 403 }
        );
      }
    }

    // 3. Published examination protection: Only allow question changes in DRAFT state
    if (exam.status !== "DRAFT" || exam.isResultPublished || exam.attempts.length > 0) {
      return NextResponse.json(
        {
          error: "Examination is locked. Questions can only be added or modified while the examination is in DRAFT status with zero candidate attempts.",
        },
        { status: 400 }
      );
    }

    // 4. Validate question data
    const body = await request.json();
    const parsed = QuestionCreateSchema.safeParse({
      ...body,
      examId,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed: " + (parsed.error.errors[0]?.message || "Invalid question parameters"),
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // 5. Format question type options & answers
    let optionsJson: string | null = null;
    if (data.type === "TRUE_FALSE") {
      optionsJson = JSON.stringify(["True", "False"]);
    } else if (data.options && data.options.length > 0) {
      optionsJson = JSON.stringify(data.options);
    }

    let correctAnswerJson: string | null = null;
    if (data.correctAnswer !== undefined && data.correctAnswer !== null) {
      correctAnswerJson = JSON.stringify(data.correctAnswer);
    }

    let acceptedAnswersJson: string | null = null;
    if (data.acceptedAnswers && data.acceptedAnswers.length > 0) {
      acceptedAnswersJson = JSON.stringify(data.acceptedAnswers);
    } else if (data.type === "SHORT_ANSWER" && typeof data.correctAnswer === "string") {
      acceptedAnswersJson = JSON.stringify([data.correctAnswer]);
    }

    const count = await prisma.question.count({ where: { examId } });

    // 6. Create question and recalculate total marks in a transaction
    const question = await prisma.$transaction(async (tx) => {
      const created = await tx.question.create({
        data: {
          examId,
          prompt: data.prompt,
          type: data.type,
          optionsJson,
          correctAnswerJson,
          acceptedAnswersJson,
          points: data.points,
          negativeMarks: data.negativeMarks || 0.0,
          unit: data.unit || "Unit 1: Foundations",
          difficulty: data.difficulty || "MEDIUM",
          rubricNotes: data.rubricNotes || null,
          orderIndex: data.orderIndex || count + 1,
        },
      });

      // Recalculate exam total marks
      const allQuestions = await tx.question.findMany({
        where: { examId },
        select: { points: true },
      });
      const newTotalMarks = allQuestions.reduce((sum, q) => sum + q.points, 0);

      await tx.exam.update({
        where: { id: examId },
        data: { totalMarks: newTotalMarks },
      });

      return created;
    });

    // 7. Audit logging
    await logAudit({
      userId: user.id,
      action: "QUESTION_ADDED",
      entityType: "Question",
      entityId: question.id,
      details: { examId, type: data.type, points: data.points, prompt: data.prompt.slice(0, 50) },
    });

    // Get updated total marks
    const updatedExam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { totalMarks: true },
    });

    return NextResponse.json(
      {
        success: true,
        question,
        totalMarks: updatedExam?.totalMarks || 0,
        message: "Question successfully added to examination question paper.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/exams/[id]/questions error:", error);
    return NextResponse.json(
      { error: "Failed to add question to examination." },
      { status: 500 }
    );
  }
}
