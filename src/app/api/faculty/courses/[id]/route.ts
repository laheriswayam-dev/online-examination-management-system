import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkFacultyCourseAccess } from "@/lib/course-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Faculty access required." }, { status: 403 });
    }

    const { id: courseId } = await params;
    await checkFacultyCourseAccess(user.id, user.role, courseId);

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        facultyAssignments: {
          include: {
            faculty: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        exams: {
          include: {
            _count: { select: { questions: true, attempts: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { enrollments: true } },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, course });
  } catch (error: any) {
    if (error.message?.includes("Forbidden")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("GET /api/faculty/courses/[id] error:", error);
    return NextResponse.json({ error: "Failed to retrieve course." }, { status: 500 });
  }
}
