import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFacultyGradebook } from "@/lib/gradebook-service";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Faculty access required." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId") || undefined;
    const examId = searchParams.get("examId") || undefined;
    const semester = searchParams.get("semester") || undefined;
    const search = searchParams.get("search") || undefined;

    const records = await getFacultyGradebook(user.id, user.role, {
      courseId,
      examId,
      semester,
      search,
    });

    return NextResponse.json({ success: true, records, count: records.length });
  } catch (error: any) {
    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("GET /api/faculty/gradebook error:", error);
    return NextResponse.json({ error: "Failed to fetch gradebook." }, { status: 500 });
  }
}
