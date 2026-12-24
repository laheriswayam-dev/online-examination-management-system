import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { RuleUpdateSchema } from "@/lib/validations";
import { updateExamRule } from "@/lib/rules-engine";
import { checkFacultyCourseAccess } from "@/lib/course-service";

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

    if (user.role === "FACULTY") {
      const exam = await prisma.exam.findUnique({
        where: { id: examId },
        select: { courseId: true },
      });
      if (!exam) {
        return NextResponse.json({ error: "Exam not found." }, { status: 404 });
      }
      await checkFacultyCourseAccess(user.id, user.role, exam.courseId);
    }

    const rules = await prisma.examRule.findMany({
      where: { examId },
      include: {
        versions: {
          orderBy: { version: "desc" },
          include: {
            changedByUser: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ success: true, rules });
  } catch (error) {
    console.error("GET /api/exams/[id]/rules error:", error);
    return NextResponse.json({ error: "Failed to fetch exam rules." }, { status: 500 });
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
    const body = await request.json();

    const parsed = RuleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { examRuleId, parameterValue, changeReason } = parsed.data;

    const ruleRecord = await prisma.examRule.findUnique({
      where: { id: examRuleId },
      include: { exam: { select: { id: true, courseId: true } } },
    });

    if (!ruleRecord || ruleRecord.examId !== examId) {
      return NextResponse.json(
        { error: "Rule does not belong to the specified examination." },
        { status: 404 }
      );
    }

    await checkFacultyCourseAccess(user.id, user.role, ruleRecord.exam.courseId);

    const result = await updateExamRule({
      examRuleId,
      parameterValue,
      changeReason,
      changedByUserId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: "Rule updated and audit version recorded.",
      updatedRule: result.updatedRule,
      versionRecord: result.newVersionEntry,
    });
  } catch (error: any) {
    console.error("POST /api/exams/[id]/rules error:", error);
    const status = error?.message?.includes("Forbidden") ? 403 : 500;
    return NextResponse.json(
      { error: error?.message || "Failed to update examination rule." },
      { status }
    );
  }
}
