import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserNotifications, getUnreadNotificationCount, markAllNotificationsAsRead } from "@/lib/notification-service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const [notifications, unreadCount] = await Promise.all([
      getUserNotifications(user.id),
      getUnreadNotificationCount(user.id),
    ]);

    return NextResponse.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to fetch notifications." }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await markAllNotificationsAsRead(user.id);
    return NextResponse.json({ success: true, message: "All notifications marked as read." });
  } catch (error) {
    console.error("POST /api/notifications error:", error);
    return NextResponse.json({ error: "Failed to mark notifications." }, { status: 500 });
  }
}
