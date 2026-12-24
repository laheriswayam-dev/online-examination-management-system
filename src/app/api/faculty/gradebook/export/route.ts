import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFacultyGradebook, generateGradebookCSV } from "@/lib/gradebook-service";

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

    const records = await getFacultyGradebook(user.id, user.role, {
      courseId,
      examId,
      semester,
    });

    const csvData = generateGradebookCSV(records);
    const filename = `meridian_gradebook_${courseId || "all"}_${Date.now()}.csv`;

    return new NextResponse(csvData, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("GET /api/faculty/gradebook/export error:", error);
    return NextResponse.json({ error: "Failed to export gradebook." }, { status: 500 });
  }
}
