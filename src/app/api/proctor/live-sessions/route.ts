import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { validateAndGetRemainingTime } from "@/lib/server-timer";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Proctor access required." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const examId = searchParams.get("examId");

    const whereClause: Record<string, unknown> = {};
    if (examId) whereClause.examId = examId;

    const attempts = await prisma.examAttempt.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            matriculationNumber: true,
            department: true,
          },
        },
        exam: {
          select: {
            id: true,
            title: true,
            durationMinutes: true,
            rules: true,
          },
        },
        telemetryEvents: {
          orderBy: { recordedAt: "desc" },
          take: 10,
        },
        _count: {
          select: { answers: true },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    // Check expiration on active attempts
    const liveSessions = await Promise.all(
      attempts.map(async (attempt) => {
        let remainingSeconds = 0;
        let isExpired = false;

        if (attempt.status === "IN_PROGRESS") {
          const check = await validateAndGetRemainingTime(attempt.id);
          remainingSeconds = check.remainingSeconds;
          isExpired = check.isExpired;
        }

        const tabSwitchCount = attempt.telemetryEvents.filter(
          (e) => e.eventType === "TAB_SWITCH"
        ).length;

        const latestHeartbeat = attempt.telemetryEvents.find(
          (e) => e.eventType === "HEARTBEAT"
        );

        const tabRule = attempt.exam.rules.find((r) => r.ruleKey === "TAB_SWITCH_LIMIT");
        const maxTabSwitches = parseInt(tabRule?.parameterValue || "3", 10);
        const hasAnomaly = tabSwitchCount >= maxTabSwitches;

        return {
          id: attempt.id,
          status: isExpired ? "TIMED_OUT" : attempt.status,
          student: attempt.student,
          exam: {
            id: attempt.exam.id,
            title: attempt.exam.title,
            durationMinutes: attempt.exam.durationMinutes,
          },
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          expiresAt: attempt.expiresAt,
          remainingSeconds,
          answersCount: attempt._count.answers,
          tabSwitchCount,
          maxTabSwitches,
          hasAnomaly,
          latestHeartbeat: latestHeartbeat
            ? {
                recordedAt: latestHeartbeat.recordedAt,
                details: latestHeartbeat.detailsJson ? JSON.parse(latestHeartbeat.detailsJson) : null,
              }
            : null,
          recentTelemetry: attempt.telemetryEvents.map((e) => ({
            id: e.id,
            type: e.eventType,
            recordedAt: e.recordedAt,
            details: e.detailsJson ? JSON.parse(e.detailsJson) : null,
            isSimulated: true, // Label clearly
          })),
          isSimulated: true, // Prominently state simulation nature
        };
      })
    );

    return NextResponse.json({
      success: true,
      simulationNotice: "ALL TELEMETRY SHOWN IS LOCALLY SIMULATED FOR ACADEMIC PROCTORING DEMONSTRATION.",
      liveSessions,
    });
  } catch (error) {
    console.error("GET /api/proctor/live-sessions error:", error);
    return NextResponse.json({ error: "Failed to fetch live proctoring sessions." }, { status: 500 });
  }
}
