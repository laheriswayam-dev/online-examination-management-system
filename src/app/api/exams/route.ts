import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ExamCreateSchema } from "@/lib/validations";
import { initializeExamRules } from "@/lib/rules-engine";
import { logAudit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 401 });
    }

    let exams;
    if (user.role === "STUDENT") {
      // Students only see examinations for courses in which they are actively enrolled
      const enrollments = await prisma.courseEnrollment.findMany({
        where: { studentId: user.id, status: "ENROLLED" },
        select: { courseId: true },
      });
      const enrolledCourseIds = enrollments.map((e) => e.courseId);

      exams = await prisma.exam.findMany({
        where: {
          courseId: { in: enrolledCourseIds },
          status: { in: ["ACTIVE", "SCHEDULED"] },
        },
        include: {
          course: true,
          _count: {
            select: { questions: true },
          },
          attempts: {
            where: { studentId: user.id },
            select: {
              id: true,
              status: true,
              startedAt: true,
              submittedAt: true,
              totalScore: true,
              isGraded: true,
              isPublished: true,
            },
          },
        },
        orderBy: { startWindow: "asc" },
      });
    } else if (user.role === "FACULTY") {
      // Faculty members only see examinations for courses assigned to them
      const assignments = await prisma.facultyCourseAssignment.findMany({
        where: { facultyId: user.id },
        select: { courseId: true },
      });
      const assignedCourseIds = assignments.map((a) => a.courseId);

      exams = await prisma.exam.findMany({
        where: {
          courseId: { in: assignedCourseIds },
        },
        include: {
          course: true,
          createdBy: {
            select: { id: true, fullName: true, email: true },
          },
          _count: {
            select: { questions: true, attempts: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Administrator institution-wide oversight
      exams = await prisma.exam.findMany({
        include: {
          course: true,
          createdBy: {
            select: { id: true, fullName: true, email: true },
          },
          _count: {
            select: { questions: true, attempts: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ success: true, exams });
  } catch (error) {
    console.error("GET /api/exams error:", error);
    return NextResponse.json({ error: "Failed to fetch examinations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Forbidden: Only Faculty and Administrators can schedule examinations." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = ExamCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Ensure Course exists or create it
    let course = await prisma.course.findUnique({
      where: { code: data.courseCode.toUpperCase() },
    });

    if (!course) {
      course = await prisma.course.create({
        data: {
          code: data.courseCode.toUpperCase(),
          title: data.courseTitle,
          department: data.department,
        },
      });
    }

    // If creator is Faculty, ensure assignment exists
    if (user.role === "FACULTY") {
      const existingAssignment = await prisma.facultyCourseAssignment.findFirst({
        where: { courseId: course.id, facultyId: user.id },
      });
      if (!existingAssignment) {
        await prisma.facultyCourseAssignment.create({
          data: {
            courseId: course.id,
            facultyId: user.id,
            role: "PRIMARY_INSTRUCTOR",
          },
        });
      }
    }

    const exam = await prisma.exam.create({
      data: {
        courseId: course.id,
        title: data.title,
        description: data.description,
        durationMinutes: data.durationMinutes,
        startWindow: new Date(data.startWindow),
        endWindow: new Date(data.endWindow),
        totalMarks: data.totalMarks,
        passMarks: data.passMarks,
        status: "DRAFT",
        createdById: user.id,
      },
    });

    // Initialize dynamic rules baseline with version 1
    await initializeExamRules(exam.id, user.id);

    await logAudit({
      userId: user.id,
      action: "EXAM_CREATED",
      entityType: "Exam",
      entityId: exam.id,
      details: { title: exam.title, courseCode: course.code },
    });

    return NextResponse.json({ success: true, exam }, { status: 201 });
  } catch (error) {
    console.error("POST /api/exams error:", error);
    return NextResponse.json({ error: "Failed to create examination." }, { status: 500 });
  }
}
