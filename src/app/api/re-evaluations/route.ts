import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { submitReEvaluationRequest } from "@/lib/re-evaluation-service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    let requests;
    if (user.role === "STUDENT") {
      requests = await prisma.reEvaluationRequest.findMany({
        where: { studentId: user.id },
        include: {
          exam: {
            include: { course: true },
          },
          attempt: {
            select: {
              id: true,
              totalScore: true,
              percentage: true,
              grade: true,
              isPublished: true,
              resultStatus: true,
            },
          },
          reviewer: {
            select: { id: true, fullName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else if (user.role === "FACULTY") {
      const assignments = await prisma.facultyCourseAssignment.findMany({
        where: { facultyId: user.id },
        select: { courseId: true },
      });
      const assignedCourseIds = assignments.map((a) => a.courseId);

      requests = await prisma.reEvaluationRequest.findMany({
        where: { courseId: { in: assignedCourseIds } },
        include: {
          student: {
            select: { id: true, fullName: true, email: true, matriculationNumber: true },
          },
          exam: {
            include: { course: true },
          },
          attempt: {
            select: {
              id: true,
              totalScore: true,
              percentage: true,
              grade: true,
              isPublished: true,
              resultStatus: true,
            },
          },
          reviewer: {
            select: { id: true, fullName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Admin universal oversight
      requests = await prisma.reEvaluationRequest.findMany({
        include: {
          student: {
            select: { id: true, fullName: true, email: true, matriculationNumber: true },
          },
          exam: {
            include: { course: true },
          },
          attempt: {
            select: {
              id: true,
              totalScore: true,
              percentage: true,
              grade: true,
              isPublished: true,
              resultStatus: true,
            },
          },
          reviewer: {
            select: { id: true, fullName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ success: true, requests });
  } catch (error) {
    console.error("GET /api/re-evaluations error:", error);
    return NextResponse.json({ error: "Failed to retrieve re-evaluation requests." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Forbidden: Only candidates may initiate re-evaluation requests." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { attemptId, questionId, reason, explanation } = body;

    if (!attemptId || !reason || !explanation) {
      return NextResponse.json(
        { error: "Attempt ID, grievance category, and detailed explanation are required." },
        { status: 400 }
      );
    }

    const reqRecord = await submitReEvaluationRequest({
      attemptId,
      studentId: user.id,
      questionId: questionId || null,
      reason,
      explanation,
    });

    return NextResponse.json({
      success: true,
      message: "Academic re-evaluation request successfully lodged for faculty review.",
      request: reqRecord,
    }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/re-evaluations error:", error);
    const status = error.message?.includes("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error.message || "Failed to submit request." }, { status });
  }
}
