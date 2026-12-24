import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getExamRulesWithHistory } from "@/lib/rules-engine";
import { logAudit } from "@/lib/audit";
import { checkFacultyCourseAccess } from "@/lib/course-service";
import { validateExamAgainstBlueprint } from "@/lib/blueprint-service";
import { parseIstDateTimeToUtc } from "@/lib/schedule-utils";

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

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: true,
        blueprint: true,
        createdBy: {
          select: { id: true, fullName: true, email: true },
        },
        questions: {
          orderBy: { orderIndex: "asc" },
        },
        attempts: {
          include: {
            student: {
              select: {
                id: true,
                fullName: true,
                email: true,
                matriculationNumber: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }

    if (user.role === "FACULTY") {
      try {
        await checkFacultyCourseAccess(user.id, user.role, exam.courseId);
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || "Forbidden: You are not assigned to instruct this course." },
          { status: 403 }
        );
      }
    }

    const rules = await getExamRulesWithHistory(examId);

    // If Student is requesting, verify enrollment, block DRAFT exams, and strip answer keys!
    if (user.role === "STUDENT") {
      const enrollment = await prisma.courseEnrollment.findUnique({
        where: {
          courseId_studentId: {
            courseId: exam.courseId,
            studentId: user.id,
          },
        },
      });

      if (
        !enrollment ||
        enrollment.status !== "ENROLLED" ||
        exam.status === "DRAFT" ||
        exam.status === "ARCHIVED" ||
        exam.status === "CANCELLED"
      ) {
        return NextResponse.json({ error: "Forbidden access to examination." }, { status: 403 });
      }

      const studentAttempts = exam.attempts.filter((a) => a.studentId === user.id);
      const hasStartedAttempt = studentAttempts.length > 0;

      // Security: Never expose question prompts or options to students before an attempt has begun
      const sanitizedQuestions = hasStartedAttempt
        ? exam.questions.map((q) => ({
            id: q.id,
            examId: q.examId,
            prompt: q.prompt,
            type: q.type,
            optionsJson: q.optionsJson,
            points: q.points,
            orderIndex: q.orderIndex,
          }))
        : [];

      return NextResponse.json({
        success: true,
        exam: {
          ...exam,
          questions: sanitizedQuestions,
          questionCount: exam.questions.length,
          rules: rules.filter((r) => r.isActive),
          attempts: studentAttempts,
        },
      });
    }

    return NextResponse.json({
      success: true,
      exam: {
        ...exam,
        rules,
      },
    });
  } catch (error) {
    console.error("GET /api/exams/[id] error:", error);
    return NextResponse.json({ error: "Failed to retrieve examination." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { id: examId } = await params;
    const body = await request.json();

    const existingExam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: true,
        questions: true,
        blueprint: true,
        attempts: { select: { id: true } },
      },
    });

    if (!existingExam) {
      return NextResponse.json({ error: "Examination not found." }, { status: 404 });
    }

    try {
      await checkFacultyCourseAccess(user.id, user.role, existingExam.courseId);
    } catch (err: any) {
      return NextResponse.json(
        { error: err.message || "Forbidden: You are not assigned to instruct this course." },
        { status: 403 }
      );
    }

    const isPublishingTransition =
      body.action === "PUBLISH_PAPER" ||
      (body.status && body.status !== "DRAFT" && existingExam.status === "DRAFT");

    if (isPublishingTransition) {
      if (existingExam.status !== "DRAFT") {
        return NextResponse.json(
          { error: `Question paper has already been published (Current status: ${existingExam.status}).` },
          { status: 400 }
        );
      }

      const targetTitle = (body.title ?? existingExam.title ?? "").trim();
      if (targetTitle.length < 3) {
        return NextResponse.json(
          { error: "Cannot publish question paper: A valid paper title (at least 3 characters) is required." },
          { status: 400 }
        );
      }

      if (!existingExam.courseId || !existingExam.course) {
        return NextResponse.json(
          { error: "Cannot publish question paper: Valid academic course association is required." },
          { status: 400 }
        );
      }

      if (!existingExam.questions || existingExam.questions.length === 0) {
        return NextResponse.json(
          { error: "Cannot publish question paper: At least one valid question must be added before publishing." },
          { status: 400 }
        );
      }

      for (const q of existingExam.questions) {
        if (!q.prompt || q.prompt.trim().length < 3 || q.points <= 0) {
          return NextResponse.json(
            { error: `Cannot publish question paper: Question "${q.prompt || q.id}" has invalid prompt or non-positive marks.` },
            { status: 400 }
          );
        }
        if ((q.type === "MCQ" || q.type === "MULTI_SELECT") && (!q.optionsJson || !q.correctAnswerJson)) {
          return NextResponse.json(
            { error: `Cannot publish question paper: Question "${q.prompt.slice(0, 40)}..." is missing options or answer key.` },
            { status: 400 }
          );
        }
        if (q.type === "TRUE_FALSE" && !q.correctAnswerJson) {
          return NextResponse.json(
            { error: `Cannot publish question paper: True/False question "${q.prompt.slice(0, 40)}..." is missing answer key.` },
            { status: 400 }
          );
        }
        if (q.type === "SHORT_ANSWER" && !q.correctAnswerJson && !q.acceptedAnswersJson) {
          return NextResponse.json(
            { error: `Cannot publish question paper: Short-answer question "${q.prompt.slice(0, 40)}..." is missing accepted answer keyword.` },
            { status: 400 }
          );
        }
      }

      const calculatedTotalMarks = existingExam.questions.reduce((sum, q) => sum + q.points, 0);
      if (calculatedTotalMarks <= 0) {
        return NextResponse.json(
          { error: "Cannot publish question paper: Total marks must be greater than zero." },
          { status: 400 }
        );
      }

      const targetPassMarks = body.passMarks !== undefined ? parseFloat(body.passMarks) : existingExam.passMarks;
      if (isNaN(targetPassMarks) || targetPassMarks <= 0 || targetPassMarks > calculatedTotalMarks) {
        return NextResponse.json(
          {
            error: `Cannot publish question paper: Passing benchmark (${targetPassMarks} pts) must be between 1 and total paper marks (${calculatedTotalMarks} pts).`,
          },
          { status: 400 }
        );
      }

      if (existingExam.blueprint) {
        const bpValidation = await validateExamAgainstBlueprint(examId);
        if (!bpValidation.isCompliant && !body.forceBlueprintOverride) {
          return NextResponse.json(
            {
              error: `Cannot publish question paper: Curricular blueprint validation failed. ${bpValidation.warnings.join(" ")}`,
              warnings: bpValidation.warnings,
            },
            { status: 400 }
          );
        }
      }

      const targetStatus = body.status === "ACTIVE" ? "ACTIVE" : "SCHEDULED";

      let nextStartWindow: Date = existingExam.startWindow;
      let nextEndWindow: Date = existingExam.endWindow;
      let nextDurationMinutes: number = existingExam.durationMinutes;

      if (targetStatus === "SCHEDULED") {
        const hasIstFields =
          body.examDate !== undefined ||
          body.startTime !== undefined ||
          body.endTime !== undefined;
        const hasIsoFields =
          body.startWindow !== undefined || body.endWindow !== undefined;

        if (!hasIstFields && !hasIsoFields) {
          return NextResponse.json(
            {
              error:
                "Cannot schedule question paper: Please provide examination date, availability start time, availability end time, and duration.",
            },
            { status: 400 }
          );
        }

        if (hasIstFields) {
          const examDate = String(body.examDate || "").trim();
          const startTime = String(body.startTime || "").trim();
          const endTime = String(body.endTime || "").trim();

          if (!examDate || !startTime || !endTime) {
            return NextResponse.json(
              {
                error:
                  "Cannot schedule question paper: Examination date, availability start time, and availability end time are required.",
              },
              { status: 400 }
            );
          }

          const parsedStart = parseIstDateTimeToUtc(examDate, startTime);
          const parsedEnd = parseIstDateTimeToUtc(examDate, endTime);

          if (!parsedStart || !parsedEnd) {
            return NextResponse.json(
              {
                error:
                  "Cannot schedule question paper: Invalid examination date or time format (expected YYYY-MM-DD and HH:mm in Asia/Kolkata IST).",
              },
              { status: 400 }
            );
          }

          nextStartWindow = parsedStart;
          nextEndWindow = parsedEnd;
        } else {
          const parsedStart = new Date(body.startWindow);
          const parsedEnd = new Date(body.endWindow);
          if (isNaN(parsedStart.getTime()) || isNaN(parsedEnd.getTime())) {
            return NextResponse.json(
              {
                error:
                  "Cannot schedule question paper: Invalid startWindow or endWindow timestamp.",
              },
              { status: 400 }
            );
          }
          nextStartWindow = parsedStart;
          nextEndWindow = parsedEnd;
        }

        const rawDuration =
          body.durationMinutes !== undefined
            ? Number(body.durationMinutes)
            : existingExam.durationMinutes;

        if (
          !Number.isFinite(rawDuration) ||
          !Number.isInteger(rawDuration) ||
          rawDuration < 5 ||
          rawDuration > 360
        ) {
          return NextResponse.json(
            {
              error:
                "Cannot schedule question paper: Examination duration must be an integer between 5 and 360 minutes.",
            },
            { status: 400 }
          );
        }
        nextDurationMinutes = rawDuration;

        // Validate schedule is not in the past (allow 60s clock drift buffer for "now" starts)
        const nowMs = Date.now();
        if (nextStartWindow.getTime() < nowMs - 60_000) {
          return NextResponse.json(
            {
              error:
                "Cannot schedule question paper: Scheduled availability start time cannot be in the past.",
            },
            { status: 400 }
          );
        }

        if (nextEndWindow.getTime() <= nextStartWindow.getTime()) {
          return NextResponse.json(
            {
              error:
                "Cannot schedule question paper: Availability start time must be strictly before availability end time.",
            },
            { status: 400 }
          );
        }
      } else {
        // targetStatus === "ACTIVE" ("Publish & Activate Now")
        const rawDuration =
          body.durationMinutes !== undefined
            ? Number(body.durationMinutes)
            : existingExam.durationMinutes;

        if (
          !Number.isFinite(rawDuration) ||
          !Number.isInteger(rawDuration) ||
          rawDuration < 5 ||
          rawDuration > 360
        ) {
          return NextResponse.json(
            {
              error:
                "Cannot activate question paper: Examination duration must be an integer between 5 and 360 minutes.",
            },
            { status: 400 }
          );
        }
        nextDurationMinutes = rawDuration;

        const now = new Date();
        if (new Date(existingExam.endWindow) <= now) {
          nextStartWindow = now;
          nextEndWindow = new Date(
            now.getTime() + Math.max(nextDurationMinutes * 2, 120) * 60_000
          );
        } else if (new Date(existingExam.startWindow) > now) {
          nextStartWindow = now;
        }
      }

      const publishedExam = await prisma.$transaction(async (tx) => {
        return tx.exam.update({
          where: { id: examId },
          data: {
            status: targetStatus,
            totalMarks: calculatedTotalMarks,
            passMarks: targetPassMarks,
            durationMinutes: nextDurationMinutes,
            startWindow: nextStartWindow,
            endWindow: nextEndWindow,
            ...(body.title ? { title: targetTitle } : {}),
          },
        });
      });

      await logAudit({
        userId: user.id,
        action: "EXAM_PAPER_PUBLISHED",
        entityType: "Exam",
        entityId: examId,
        details: {
          previousStatus: existingExam.status,
          newStatus: targetStatus,
          questionCount: existingExam.questions.length,
          totalMarks: calculatedTotalMarks,
          passMarks: targetPassMarks,
          durationMinutes: nextDurationMinutes,
          startWindow: nextStartWindow.toISOString(),
          endWindow: nextEndWindow.toISOString(),
          courseCode: existingExam.course.code,
        },
      });

      return NextResponse.json({
        success: true,
        message:
          targetStatus === "SCHEDULED"
            ? "Question paper certified and scheduled."
            : "Question paper certified and activated for immediate sitting.",
        exam: publishedExam,
      });
    }

    // Prevent modifying locked published papers with existing attempts
    if (
      (existingExam.status === "COMPLETED" || existingExam.isResultPublished || existingExam.attempts.length > 0) &&
      (body.totalMarks !== undefined || body.passMarks !== undefined || body.durationMinutes !== undefined || body.status === "DRAFT")
    ) {
      return NextResponse.json(
        { error: "Cannot revert or alter core parameters of a locked examination with student attempt records." },
        { status: 400 }
      );
    }

    const allowedUpdates: Record<string, unknown> = {};
    if (body.status) allowedUpdates.status = body.status;
    if (body.title) allowedUpdates.title = body.title;
    if (body.description !== undefined) allowedUpdates.description = body.description;
    if (body.durationMinutes) allowedUpdates.durationMinutes = parseInt(body.durationMinutes, 10);
    if (body.totalMarks) allowedUpdates.totalMarks = parseFloat(body.totalMarks);
    if (body.passMarks) allowedUpdates.passMarks = parseFloat(body.passMarks);

    const updated = await prisma.exam.update({
      where: { id: examId },
      data: allowedUpdates,
    });

    await logAudit({
      userId: user.id,
      action: "EXAM_UPDATED",
      entityType: "Exam",
      entityId: examId,
      details: allowedUpdates,
    });

    return NextResponse.json({ success: true, exam: updated });
  } catch (error) {
    console.error("PUT /api/exams/[id] error:", error);
    return NextResponse.json({ error: "Failed to update examination." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { id: examId } = await params;
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode") || "DELETE";

    const existingExam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: true,
        _count: {
          select: {
            attempts: true,
            reEvaluations: true,
            questions: true,
          },
        },
      },
    });

    if (!existingExam) {
      return NextResponse.json({ error: "Examination paper not found." }, { status: 404 });
    }

    try {
      await checkFacultyCourseAccess(user.id, user.role, existingExam.courseId);
    } catch (err: any) {
      return NextResponse.json(
        { error: err.message || "Forbidden: You are not assigned to instruct this course." },
        { status: 403 }
      );
    }

    const hasAttemptsOrResults =
      existingExam._count.attempts > 0 ||
      existingExam._count.reEvaluations > 0 ||
      existingExam.isResultPublished;

    // Case C: Paper has existing student attempts, submissions, grades, or official results
    if (hasAttemptsOrResults) {
      if (mode === "ARCHIVE") {
        const archivedExam = await prisma.exam.update({
          where: { id: examId },
          data: { status: "ARCHIVED" },
        });

        await logAudit({
          userId: user.id,
          action: "EXAM_PAPER_ARCHIVED",
          entityType: "Exam",
          entityId: examId,
          details: {
            title: existingExam.title,
            courseCode: existingExam.course.code,
            previousStatus: existingExam.status,
            attemptsCount: existingExam._count.attempts,
          },
        });

        return NextResponse.json({
          success: true,
          archived: true,
          message: `Question paper "${existingExam.title}" has been archived and removed from active student availability while preserving all ${existingExam._count.attempts} historical student attempt(s) and results.`,
          exam: archivedExam,
        });
      }

      return NextResponse.json(
        {
          error: `Cannot permanently delete "${existingExam.title}": This examination has ${existingExam._count.attempts} recorded student attempt(s)/result(s). Permanent deletion is blocked to preserve academic transcript history and audit integrity. You may Archive this paper instead.`,
          canArchive: true,
          attemptsCount: existingExam._count.attempts,
        },
        { status: 409 }
      );
    }

    // Case A & B: Zero attempts/submissions/results -> Safe to permanently delete (or archive if explicitly requested)
    if (mode === "ARCHIVE") {
      const archivedExam = await prisma.exam.update({
        where: { id: examId },
        data: { status: "ARCHIVED" },
      });

      await logAudit({
        userId: user.id,
        action: "EXAM_PAPER_ARCHIVED",
        entityType: "Exam",
        entityId: examId,
        details: {
          title: existingExam.title,
          courseCode: existingExam.course.code,
          previousStatus: existingExam.status,
          attemptsCount: 0,
        },
      });

      return NextResponse.json({
        success: true,
        archived: true,
        message: `Question paper "${existingExam.title}" has been cancelled and archived.`,
        exam: archivedExam,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.exam.delete({
        where: { id: examId },
      });
    });

    await logAudit({
      userId: user.id,
      action: "EXAM_PAPER_DELETED",
      entityType: "Exam",
      entityId: examId,
      details: {
        title: existingExam.title,
        courseCode: existingExam.course.code,
        previousStatus: existingExam.status,
        questionCount: existingExam._count.questions,
      },
    });

    return NextResponse.json({
      success: true,
      deleted: true,
      message: `Question paper "${existingExam.title}" (${existingExam.status}) has been permanently deleted.`,
    });
  } catch (error) {
    console.error("DELETE /api/exams/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete examination question paper." },
      { status: 500 }
    );
  }
}
