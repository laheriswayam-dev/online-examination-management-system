import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { checkAttemptRuleViolations } from "@/lib/rules-engine";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id: attemptId } = await params;
    const body = await request.json();

    const eventType = body.eventType || "HEARTBEAT";
    const details = body.details || {};

    // Record telemetry event with explicit isSimulated: true
    await prisma.proctorTelemetryEvent.create({
      data: {
        attemptId,
        eventType,
        detailsJson: JSON.stringify(details),
        isSimulated: true, // Prominently identifies telemetry as simulated
      },
    });

    // Check if any rule violation has occurred
    const violations = await checkAttemptRuleViolations(attemptId);

    return NextResponse.json({
      success: true,
      telemetryAcknowledged: true,
      isSimulated: true,
      violationReport: violations,
    });
  } catch (error) {
    console.error("POST /api/student/attempts/[id]/telemetry error:", error);
    return NextResponse.json({ error: "Failed to process telemetry." }, { status: 500 });
  }
}
