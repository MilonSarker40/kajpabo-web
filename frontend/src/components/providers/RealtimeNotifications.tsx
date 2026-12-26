"use client";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useNotificationSocket } from "@/modules/notifications/useNotificationSocket";

interface ActiveNotificationSocketProps {
  userId: string;
}

function ActiveNotificationSocket({ userId }: ActiveNotificationSocketProps) {
  useNotificationSocket({
    currentUserId: userId,
  });

  return null;
}

export default function RealtimeNotifications() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized || !isAuthenticated || !user?.id) {
    return null;
  }

  return (
    <ActiveNotificationSocket
      key={`${user.id}:${user.role}`}
      userId={user.id}
    />
  );
}
