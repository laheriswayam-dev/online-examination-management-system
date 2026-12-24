import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFacultyAssignedCourses } from "@/lib/course-service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Faculty access required." }, { status: 403 });
    }

    const courses = await getFacultyAssignedCourses(user.id, user.role);
    return NextResponse.json({ success: true, courses });
  } catch (error) {
    console.error("GET /api/faculty/courses error:", error);
    return NextResponse.json({ error: "Failed to fetch assigned courses." }, { status: 500 });
  }
}
