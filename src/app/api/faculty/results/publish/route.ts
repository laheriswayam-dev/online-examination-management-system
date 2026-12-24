import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { publishExamResults, unpublishExamResults } from "@/lib/result-service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Forbidden: Only authorized faculty or administrators may publish examination results." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { examId, action = "publish", force = false } = body;

    if (!examId) {
      return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
    }

    if (action === "unpublish") {
      const result = await unpublishExamResults({
        examId,
        facultyId: user.id,
        facultyRole: user.role,
      });
      return NextResponse.json({ success: true, message: "Results reverted to draft status.", result });
    }

    const result = await publishExamResults({
      examId,
      facultyId: user.id,
      facultyRole: user.role,
      force: Boolean(force),
    });

    return NextResponse.json({
      success: true,
      message: `Examination results successfully published for ${result.count} candidate submissions.`,
      result,
    });
  } catch (error: any) {
    console.error("POST /api/faculty/results/publish error:", error);
    const status = error.message?.includes("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error.message || "Failed to publish results." }, { status });
  }
}
