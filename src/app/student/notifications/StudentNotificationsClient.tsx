"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  CheckCheck,
  Inbox,
} from "lucide-react";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export default function StudentNotificationsClient({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id: string, link?: string | null) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "POST" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      if (link) {
        router.push(link);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch("/api/notifications", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const displayedNotifications =
    filter === "UNREAD" ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <Bell className="w-4 h-4" />
            <span>Candidate Notifications</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Notices & Academic Announcements
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Certified exam schedule notices, submission receipts, scorecard publication alerts, and appeal responses.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#FBF9F5] text-[#163828] border border-[#E8E3DA] rounded-md text-xs font-semibold shadow-xs transition-colors inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All as Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-[#E8E3DA] pb-2 text-xs">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
            filter === "ALL"
              ? "bg-[#163828] text-white"
              : "text-[#48544E] hover:bg-[#FBF9F5]"
          }`}
        >
          All Notices ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("UNREAD")}
          className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
            filter === "UNREAD"
              ? "bg-[#163828] text-white"
              : "text-[#48544E] hover:bg-[#FBF9F5]"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xs overflow-hidden divide-y divide-[#E8E3DA]">
        {displayedNotifications.length === 0 ? (
          <div className="py-16 text-center text-[#75837B]">
            <Inbox className="w-10 h-10 mx-auto mb-3 text-[#E8E3DA]" />
            <p className="text-sm font-medium text-[#18221D]">
              {filter === "UNREAD" ? "No unread notifications" : "No notifications received yet"}
            </p>
            <p className="text-xs text-[#75837B] mt-1">
              Examination publication notices and appeal decisions will appear here.
            </p>
          </div>
        ) : (
          displayedNotifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleMarkAsRead(notif.id, notif.link)}
              className={`p-4 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                notif.isRead
                  ? "bg-[#FFFFFF] hover:bg-[#FBF9F5]/70"
                  : "bg-[#EBF3EE]/40 hover:bg-[#EBF3EE]/60"
              }`}
            >
              <div className="flex items-start space-x-3.5">
                <div
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                    notif.isRead ? "bg-transparent border border-[#75837B]" : "bg-[#163828]"
                  }`}
                />
                <div>
                  <h3 className="font-semibold text-xs text-[#18221D]">{notif.title}</h3>
                  <p className="text-xs text-[#48544E] mt-1 leading-relaxed">
                    {notif.message}
                  </p>
                  <span className="text-[10px] font-mono text-[#75837B] mt-1.5 block">
                    {new Date(notif.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {notif.link && (
                <div className="shrink-0 text-[#163828] p-1.5 hover:bg-[#E8E3DA] rounded">
                  <ExternalLink className="w-4 h-4" />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
