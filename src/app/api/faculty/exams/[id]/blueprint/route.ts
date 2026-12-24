import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkFacultyCourseAccess } from "@/lib/course-service";
import { upsertExamBlueprint, validateExamAgainstBlueprint } from "@/lib/blueprint-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    const { id } = await params;
    const exam = await prisma.exam.findUnique({
      where: { id },
      select: { courseId: true },
    });

    if (!exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    await checkFacultyCourseAccess(user.id, user.role, exam.courseId);

    const validation = await validateExamAgainstBlueprint(id);
    return NextResponse.json({ success: true, ...validation });
  } catch (error: any) {
    console.error("GET /api/faculty/exams/[id]/blueprint error:", error);
    const code = error.message?.includes("Forbidden") ? 403 : 500;
    return NextResponse.json({ error: error.message || "Failed to retrieve blueprint." }, { status: code });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    const { id } = await params;
    const exam = await prisma.exam.findUnique({
      where: { id },
      select: { courseId: true },
    });

    if (!exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    await checkFacultyCourseAccess(user.id, user.role, exam.courseId);

    const body = await request.json();
    const { unitDistribution, difficultyDistribution, questionTypeDistribution, totalMarks } = body;

    if (!unitDistribution || !Array.isArray(unitDistribution) || !totalMarks) {
      return NextResponse.json(
        { error: "Unit distribution array and total marks are required." },
        { status: 400 }
      );
    }

    const blueprint = await upsertExamBlueprint({
      examId: id,
      unitDistribution,
      difficultyDistribution,
      questionTypeDistribution,
      totalMarks: Number(totalMarks),
    });

    const validation = await validateExamAgainstBlueprint(id);

    return NextResponse.json({
      success: true,
      message: "Curricular examination blueprint saved successfully.",
      blueprint,
      validation,
    });
  } catch (error: any) {
    console.error("POST /api/faculty/exams/[id]/blueprint error:", error);
    const code = error.message?.includes("Forbidden") ? 403 : 500;
    return NextResponse.json({ error: error.message || "Failed to update blueprint." }, { status: code });
  }
}
