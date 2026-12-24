import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkFacultyCourseAccess, getCourseStudentRoster, getStudentCourseDetail } from "@/lib/course-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Faculty access required." }, { status: 403 });
    }

    const { id: courseId } = await params;
    await checkFacultyCourseAccess(user.id, user.role, courseId);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const studentId = searchParams.get("studentId") || undefined;

    // Granular single student performance detail view
    if (studentId) {
      const studentDetail = await getStudentCourseDetail(courseId, studentId);
      return NextResponse.json({ success: true, studentDetail });
    }

    const rosterData = await getCourseStudentRoster(courseId, { search, status });
    return NextResponse.json({ success: true, ...rosterData });
  } catch (error: any) {
    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("GET /api/faculty/courses/[id]/roster error:", error);
    return NextResponse.json({ error: "Failed to fetch student roster." }, { status: 500 });
  }
}
