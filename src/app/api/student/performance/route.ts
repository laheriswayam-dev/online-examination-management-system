import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getStudentTranscript } from "@/lib/course-service";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedStudentId = searchParams.get("studentId");

    let targetStudentId = user.id;

    if (user.role === "STUDENT") {
      targetStudentId = user.id;
    } else if (requestedStudentId) {
      targetStudentId = requestedStudentId;
    }

    const transcript = await getStudentTranscript(targetStudentId);

    return NextResponse.json({ success: true, transcript });
  } catch (error) {
    console.error("GET /api/student/performance error:", error);
    return NextResponse.json({ error: "Failed to retrieve student academic record." }, { status: 500 });
  }
}
