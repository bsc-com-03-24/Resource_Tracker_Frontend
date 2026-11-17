'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { notificationService } from '@/app/services/NotificationService';

export default function NotificationSlot() {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadUnread = async () => {
      try {
        const notifications = await notificationService.getAll();
        if (!active) return;
        setUnreadCount(notifications.filter((notification) => !notification.isRead).length);
      } catch {
        if (active) setUnreadCount(0);
      }
    };

    void loadUnread();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Link
      href="/Notifications"
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      className="relative inline-flex items-center justify-center rounded-lg p-2 text-[#5f6b66] transition hover:bg-[#f1f0ec] hover:text-[#1f3d36]"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#b5593a] px-1 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
