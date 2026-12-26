"use client";

import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "./auth.store";
import { useNotificationSocket } from "@/modules/notifications/useNotificationSocket";

// ==========================================
// TYPES
// ==========================================

interface AuthProviderProps {
  children: ReactNode;
}

interface NotificationConnectionProps {
  userId: string;
}

// ==========================================
// GLOBAL NOTIFICATION CONNECTION
// ==========================================

function NotificationConnection({ userId }: NotificationConnectionProps) {
  useNotificationSocket({
    currentUserId: userId,
  });

  return null;
}

// ==========================================
// AUTH PROVIDER
// ==========================================

export default function AuthProvider({ children }: AuthProviderProps) {
  const hydrate = useAuthStore((state) => state.hydrate);
  const userId = useAuthStore((state) => state.user?.id);
  const userRole = useAuthStore((state) => state.user?.role);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // ========================================
  // INITIALIZE AUTHENTICATION
  // ========================================

  useEffect(() => {
    if (!isInitialized) {
      void hydrate();
    }
  }, [hydrate, isInitialized]);

  // ========================================
  // VERIFY AUTHENTICATED SESSION
  // ========================================

  const canConnect =
    isInitialized && isAuthenticated && Boolean(userId) && Boolean(userRole);

  // ========================================
  // RENDER APPLICATION
  // ========================================

  return (
    <>
      {canConnect && userId && (
        <NotificationConnection key={`${userId}:${userRole}`} userId={userId} />
      )}

      {children}
    </>
  );
}
