import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { markNotificationAsRead } from "@/lib/notification-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;
    await markNotificationAsRead(id, user.id);

    return NextResponse.json({ success: true, message: "Notification marked as read." });
  } catch (error) {
    console.error("POST /api/notifications/[id]/read error:", error);
    return NextResponse.json({ error: "Failed to update notification." }, { status: 500 });
  }
}
