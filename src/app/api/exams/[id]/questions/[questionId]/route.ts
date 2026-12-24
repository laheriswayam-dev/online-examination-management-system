import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { QuestionUpdateSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { id: examId, questionId } = await params;

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: { attempts: { select: { id: true } } },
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
          { error: "Forbidden: You are not assigned to instruct the course for this examination." },
          { status: 403 }
        );
      }
    }

    if (exam.status !== "DRAFT" || exam.isResultPublished || exam.attempts.length > 0) {
      return NextResponse.json(
        { error: "Cannot modify questions for a published or active examination." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = QuestionUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateData: any = {};
    if (data.prompt) updateData.prompt = data.prompt;
    if (data.type) updateData.type = data.type;
    if (data.points !== undefined) updateData.points = data.points;
    if (data.negativeMarks !== undefined) updateData.negativeMarks = data.negativeMarks;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.difficulty !== undefined) updateData.difficulty = data.difficulty;
    if (data.rubricNotes !== undefined) updateData.rubricNotes = data.rubricNotes;
    if (data.orderIndex !== undefined) updateData.orderIndex = data.orderIndex;

    if (data.type === "TRUE_FALSE") {
      updateData.optionsJson = JSON.stringify(["True", "False"]);
    } else if (data.options !== undefined) {
      updateData.optionsJson = data.options ? JSON.stringify(data.options) : null;
    }

    if (data.correctAnswer !== undefined) {
      updateData.correctAnswerJson = data.correctAnswer !== null ? JSON.stringify(data.correctAnswer) : null;
    }

    if (data.acceptedAnswers !== undefined) {
      updateData.acceptedAnswersJson = data.acceptedAnswers ? JSON.stringify(data.acceptedAnswers) : null;
    }

    const updatedQuestion = await prisma.$transaction(async (tx) => {
      const updated = await tx.question.update({
        where: { id: questionId },
        data: updateData,
      });

      const allQuestions = await tx.question.findMany({
        where: { examId },
        select: { points: true },
      });
      const newTotalMarks = allQuestions.reduce((sum, q) => sum + q.points, 0);

      await tx.exam.update({
        where: { id: examId },
        data: { totalMarks: newTotalMarks },
      });

      return updated;
    });

    await logAudit({
      userId: user.id,
      action: "QUESTION_UPDATED",
      entityType: "Question",
      entityId: questionId,
      details: { examId, updateData },
    });

    return NextResponse.json({ success: true, question: updatedQuestion });
  } catch (error) {
    console.error("PUT /api/exams/[id]/questions/[questionId] error:", error);
    return NextResponse.json({ error: "Failed to update question." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { id: examId, questionId } = await params;

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: { attempts: { select: { id: true } } },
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
          { error: "Forbidden: You are not assigned to instruct the course for this examination." },
          { status: 403 }
        );
      }
    }

    if (exam.status !== "DRAFT" || exam.isResultPublished || exam.attempts.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete questions from an active or published examination." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.question.delete({ where: { id: questionId } });

      const allQuestions = await tx.question.findMany({
        where: { examId },
        select: { points: true },
      });
      const newTotalMarks = allQuestions.reduce((sum, q) => sum + q.points, 0);

      await tx.exam.update({
        where: { id: examId },
        data: { totalMarks: newTotalMarks },
      });
    });

    await logAudit({
      userId: user.id,
      action: "QUESTION_DELETED",
      entityType: "Question",
      entityId: questionId,
      details: { examId },
    });

    return NextResponse.json({ success: true, message: "Question successfully removed." });
  } catch (error) {
    console.error("DELETE /api/exams/[id]/questions/[questionId] error:", error);
    return NextResponse.json({ error: "Failed to delete question." }, { status: 500 });
  }
}
