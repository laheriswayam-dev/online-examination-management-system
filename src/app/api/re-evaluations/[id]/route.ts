import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { reviewReEvaluation } from "@/lib/re-evaluation-service";
import { checkFacultyCourseAccess } from "@/lib/course-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    const { id } = await params;
    const reqRecord = await prisma.reEvaluationRequest.findUnique({
      where: { id },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, matriculationNumber: true, department: true },
        },
        exam: {
          include: {
            course: true,
            questions: true,
          },
        },
        attempt: {
          include: {
            answers: true,
          },
        },
        reviewer: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    if (!reqRecord) {
      return NextResponse.json({ error: "Re-evaluation request not found." }, { status: 404 });
    }

    // Role verification
    if (user.role === "STUDENT" && reqRecord.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    if (user.role === "FACULTY") {
      try {
        await checkFacultyCourseAccess(user.id, user.role, reqRecord.exam.courseId);
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || "Forbidden access." },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ success: true, request: reqRecord });
  } catch (error) {
    console.error("GET /api/re-evaluations/[id] error:", error);
    return NextResponse.json({ error: "Failed to retrieve re-evaluation." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Forbidden: Only faculty or administrators may review re-evaluation requests." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { status, revisedScore, reviewerRemarks } = body;

    if (!status || !reviewerRemarks) {
      return NextResponse.json(
        { error: "Status and substantive examiner remarks are required." },
        { status: 400 }
      );
    }

    const updated = await reviewReEvaluation({
      requestId: id,
      facultyId: user.id,
      facultyRole: user.role,
      status,
      revisedScore: revisedScore !== undefined && revisedScore !== "" ? Number(revisedScore) : null,
      reviewerRemarks,
    });

    return NextResponse.json({
      success: true,
      message: `Re-evaluation request marked as ${status}.`,
      request: updated,
    });
  } catch (error: any) {
    console.error("POST /api/re-evaluations/[id] error:", error);
    const code = error.message?.includes("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error.message || "Failed to update re-evaluation." }, { status: code });
  }
}
