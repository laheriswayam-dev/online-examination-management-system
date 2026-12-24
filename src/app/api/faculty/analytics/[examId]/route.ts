import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getExamAnalytics } from "@/lib/analytics-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ examId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Faculty access required." }, { status: 403 });
    }

    const { examId } = await params;
    const analytics = await getExamAnalytics(examId, user.id, user.role);

    return NextResponse.json({ success: true, analytics });
  } catch (error: any) {
    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("GET /api/faculty/analytics/[examId] error:", error);
    return NextResponse.json({ error: "Failed to generate examination analytics." }, { status: 500 });
  }
}
