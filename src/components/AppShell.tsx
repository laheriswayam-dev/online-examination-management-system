"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LogOut,
  Bell,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import {
  getNavItemsForRole,
  resolveActiveNavId,
  getSectionTitleForPath,
  NavItemConfig,
} from "@/lib/navigation";
import type { SessionUser } from "@/types";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface AppShellProps {
  user?: SessionUser | null;
  title?: string;
  breadcrumbs?: { label: string; href?: string }[];
  children: React.ReactNode;
}

export default function AppShell({
  user,
  title,
  breadcrumbs,
  children,
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isBellOpen, setIsBellOpen] = useState<boolean>(false);
  const bellRef = useRef<HTMLDivElement>(null);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Notifications polling
  useEffect(() => {
    if (!user) return;

    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);
          }
        }
      } catch (err) {
        console.error("Failed to load notifications:", err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [user]);

  // Click outside notification dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      try {
        await fetch(`/api/notifications/${notif.id}/read`, { method: "POST" });
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error(err);
      }
    }
    setIsBellOpen(false);
    if (notif.link) {
      router.push(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", { method: "POST" });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // If no user, render public navigation
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
        <header className="border-b border-[#E8E3DA] bg-[#FFFFFF] sticky top-0 z-40 shadow-[0_1px_2px_rgba(24,34,29,0.03)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-md bg-[#163828] flex items-center justify-center text-[#FBF9F5] shadow-sm group-hover:bg-[#1E4D38] transition-colors">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <span className="font-serif text-xl tracking-tight font-medium text-[#18221D] block leading-none">
                  MERIDIAN
                </span>
                <span className="text-[11px] font-sans text-[#75837B] tracking-wider uppercase">
                  University Examination System
                </span>
              </div>
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium transition-colors"
            >
              Sign In
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  // Navigation Items per Role via Centralized Resolver
  const navItems: NavItemConfig[] = getNavItemsForRole(user.role, unreadCount);
  const activeNavId = resolveActiveNavId(navItems, pathname);

  const roleBadgeColor =
    user.role === "ADMIN"
      ? "bg-[#8C1D2F]/10 text-[#8C1D2F] border-[#8C1D2F]/20"
      : user.role === "FACULTY"
      ? "bg-[#163828]/10 text-[#163828] border-[#163828]/20"
      : "bg-[#1B663E]/10 text-[#1B663E] border-[#1B663E]/20";

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E8E3DA]">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-[#E8E3DA]">
        <Link href={user.role === "ADMIN" ? "/admin" : user.role === "FACULTY" ? "/faculty" : "/student"} className="flex items-center space-x-3 group">
          <div className="w-9 h-9 rounded-md bg-[#163828] flex items-center justify-center text-[#FBF9F5] shadow-xs group-hover:bg-[#1E4D38] transition-colors">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif text-lg tracking-tight font-medium text-[#18221D] block leading-none">
              MERIDIAN
            </span>
            <span className="text-[10px] font-sans text-[#75837B] tracking-wider uppercase">
              Examination SaaS
            </span>
          </div>
        </Link>
      </div>

      {/* User Identity Card */}
      <div className="px-5 py-4 border-b border-[#E8E3DA] bg-[#FBF9F5]/70">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-[#163828] text-white flex items-center justify-center text-xs font-serif font-bold">
            {user.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#18221D] truncate leading-tight">
              {user.fullName}
            </p>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border uppercase tracking-wider ${roleBadgeColor}`}>
                {user.role}
              </span>
              {user.matriculationNumber && (
                <span className="text-[10px] font-mono text-[#75837B] truncate">
                  {user.matriculationNumber}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Group */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-[#75837B]">
          {user.role} Navigation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeNavId;

          if (item.href === "#notifications") {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIsBellOpen(true)}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#163828] focus:ring-offset-1 ${
                  active
                    ? "bg-[#163828] text-white shadow-xs font-semibold"
                    : "text-[#48544E] hover:text-[#18221D] hover:bg-[#F5F1EA]"
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Icon className={`w-4 h-4 shrink-0 transition-colors ${active ? "text-white" : "text-[#75837B]"}`} />
                  <span className={active ? "text-white font-semibold" : "text-[#48544E]"}>{item.label}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span aria-hidden="true" className="bg-[#8C1D2F] text-white text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              className={`flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#163828] focus:ring-offset-1 ${
                active
                  ? "bg-[#163828] text-white shadow-xs font-semibold"
                  : "text-[#48544E] hover:text-[#18221D] hover:bg-[#F5F1EA]"
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    active ? "text-white" : "text-[#75837B]"
                  }`}
                />
                <span className={active ? "text-white font-semibold" : "text-[#48544E]"}>{item.label}</span>
              </div>
              {item.badge && item.badge > 0 ? (
                <span aria-hidden="true" className="bg-[#8C1D2F] text-white text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {/* Sidebar Footer / Sign Out */}
      <div className="p-3 border-t border-[#E8E3DA] bg-[#FBF9F5]/40">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center space-x-2 px-3 py-2 rounded-md text-xs font-medium text-[#8C1D2F] hover:bg-[#8C1D2F]/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FBF9F5]">
      {/* Desktop Persistent Left Sidebar (256px wide) */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-40 shadow-xs">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full shadow-2xl z-10 flex flex-col">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 text-[#75837B] hover:text-[#18221D] p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0">
        {/* Minimal Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF] border-b border-[#E8E3DA] px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-xs">
          {/* Left: Mobile hamburger & breadcrumbs */}
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-md text-[#75837B] hover:text-[#18221D] hover:bg-[#F5F1EA]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb / Title */}
            <div className="flex items-center space-x-2 text-xs text-[#75837B]">
              <span className="font-serif text-sm font-semibold text-[#18221D]">
                {title || getSectionTitleForPath(pathname)}
              </span>
              {breadcrumbs && breadcrumbs.length > 0 && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-[#E8E3DA]" />
                  {breadcrumbs.map((b, i) => (
                    <span key={i} className="flex items-center space-x-2">
                      {b.href ? (
                        <Link href={b.href} className="hover:text-[#18221D]">
                          {b.label}
                        </Link>
                      ) : (
                        <span className="text-[#18221D] font-medium">{b.label}</span>
                      )}
                      {i < breadcrumbs.length - 1 && (
                        <ChevronRight className="w-3.5 h-3.5 text-[#E8E3DA]" />
                      )}
                    </span>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Right: Notifications & Quick User Profile */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setIsBellOpen(!isBellOpen)}
                className="relative p-2 text-[#75837B] hover:text-[#18221D] hover:bg-[#F5F1EA] rounded-full transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-[#8C1D2F] text-white text-[9px] font-bold rounded-full flex items-center justify-center font-mono">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {isBellOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E8E3DA] flex items-center justify-between bg-[#FBF9F5]">
                    <div className="flex items-center space-x-2">
                      <span className="font-serif text-sm font-semibold text-[#18221D]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] font-mono font-bold bg-[#8C1D2F] text-white px-1.5 py-0.2 rounded-full">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[11px] text-[#163828] hover:underline font-medium"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#E8E3DA]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#75837B]">
                        No notifications found.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotificationClick(n)}
                          className={`p-3.5 text-xs cursor-pointer transition-colors ${
                            n.isRead
                              ? "bg-[#FFFFFF] text-[#48544E] hover:bg-[#FBF9F5]"
                              : "bg-[#EBF3EE]/40 text-[#18221D] hover:bg-[#EBF3EE]/60 font-medium"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-xs leading-snug">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#163828] flex-shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#75837B] mt-1 line-clamp-2">
                            {n.message}
                          </p>
                          <span className="text-[10px] text-[#75837B] font-mono mt-1 block">
                            {new Date(n.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Role & Name Pill */}
            <div className="flex items-center space-x-2 pl-2 border-l border-[#E8E3DA]">
              <div className="w-7 h-7 rounded-full bg-[#163828] text-white flex items-center justify-center text-xs font-serif font-bold">
                {user.fullName[0]}
              </div>
              <div className="hidden sm:block text-left">
                <span className="text-xs font-medium text-[#18221D] block leading-none">
                  {user.fullName}
                </span>
                <span className="text-[10px] text-[#75837B] font-mono">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 w-full">{children}</main>
      </div>
    </div>
  );
}
