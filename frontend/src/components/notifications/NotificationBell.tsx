"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useNotificationStore } from "@/modules/notifications/notification.store";

// ==========================================
// TYPES
// ==========================================

interface NotificationBellProps {
  className?: string;
  iconSize?: number;
  showBadge?: boolean;
}

// ==========================================
// CONFIGURATION
// ==========================================

const NOTIFICATION_ROUTE = "/dashboard/notifications";
const MAX_BADGE_COUNT = 99;

// ==========================================
// NOTIFICATION BELL
// ==========================================

export default function NotificationBell({
  className = "",
  iconSize = 22,
  showBadge = true,
}: NotificationBellProps) {
  const pathname = usePathname();

  // AUTHENTICATION
  const userId = useAuthStore((state) => state.user?.id);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // NOTIFICATION STATE
  // unreadCount is the total number of unread notifications for the
  // account, not just the notifications on the currently loaded page.
  // Checking ownerUserId prevents another account's count being displayed.
  const unreadCount = useNotificationStore((state) =>
    userId && state.ownerUserId === userId ? state.unreadCount : 0,
  );

  // AUTHORIZATION
  if (!isInitialized || !isAuthenticated || !userId) {
    return null;
  }

  // DERIVED STATE
  const count = Number.isFinite(unreadCount)
    ? Math.max(0, Math.floor(unreadCount))
    : 0;
  const hasUnread = count > 0;
  const badgeLabel = count > MAX_BADGE_COUNT ? "99+" : String(count);
  const isActive =
    pathname === NOTIFICATION_ROUTE ||
    Boolean(pathname?.startsWith(`${NOTIFICATION_ROUTE}/`));
  const accessibleLabel = hasUnread
    ? `Notifications, ${count} unread`
    : "Notifications";

  // ========================================
  // RENDER
  // ========================================

  // DashboardShell owns the notification socket and REST synchronization.
  // This component only reads the shared store; it does not start requests
  // or register any additional socket listeners.
  return (
    <Link
      href={NOTIFICATION_ROUTE}
      title={accessibleLabel}
      aria-label={accessibleLabel}
      aria-current={isActive ? "page" : undefined}
      className={`
        group relative inline-flex
        size-11 shrink-0 items-center justify-center
        rounded-xl border
        transition-colors duration-200
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-indigo-500
        focus-visible:ring-offset-2
        ${
          isActive
            ? "border-indigo-100 bg-indigo-50 text-indigo-600"
            : "border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-indigo-600"
        }
        ${className}
      `}
    >
      {/* BELL ICON */}

      <Bell
        size={iconSize}
        strokeWidth={1.8}
        aria-hidden="true"
        className="transition-transform duration-200 motion-safe:group-hover:rotate-12"
      />

      {/* UNREAD BADGE */}

      {showBadge && hasUnread && (
        <span
          aria-hidden="true"
          className="
            pointer-events-none
            absolute -right-1 -top-1
            inline-flex h-5 min-w-5
            items-center justify-center
            rounded-full border-2 border-white
            bg-red-500 px-1
            text-[10px] font-bold
            leading-none text-white
            tabular-nums shadow-sm
          "
        >
          {badgeLabel}
        </span>
      )}
    </Link>
  );
}
