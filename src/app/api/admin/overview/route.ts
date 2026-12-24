import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
    }

    const [
      totalExams,
      activeExams,
      totalStudents,
      totalFaculty,
      totalAttempts,
      pendingGradingCount,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.exam.count(),
      prisma.exam.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "FACULTY" } }),
      prisma.examAttempt.count(),
      prisma.examAttempt.count({ where: { isGraded: false, status: { in: ["SUBMITTED", "TIMED_OUT"] } } }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { id: true, fullName: true, role: true, email: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      stats: {
        totalExams,
        activeExams,
        totalStudents,
        totalFaculty,
        totalAttempts,
        pendingGradingCount,
      },
      recentAuditLogs,
    });
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json({ error: "Failed to fetch admin overview." }, { status: 500 });
  }
}
