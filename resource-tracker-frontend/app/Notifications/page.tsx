"use client";

import { useState } from "react";

type Notification = {
    id: number;
    title: string;
    message: string;
    createdAt: string;
    isRead: boolean;
};

const initialNotifications: Notification[] = [
    {
        id: 1,
        title: "Resource Request Approved",
        message:
            "Your request for a laptop has been approved. You can collect it from the resource office during working hours.",
        createdAt: "2026-10-12T08:30:00",
        isRead: false,
    },
    {
        id: 2,
        title: "New Resource Available",
        message:
            "A new projector is available in the resource centre. You can submit a borrowing request if you need it.",
        createdAt: "2026-10-11T14:00:00",
        isRead: false,
    },
    {
        id: 3,
        title: "Resource Returned Successfully",
        message:
            "Your borrowed keyboard has been marked as returned. Thank you for using the Resource Tracker system.",
        createdAt: "2026-10-10T10:15:00",
        isRead: true,
    },
    {
        id: 4,
        title: "Upcoming Return Date",
        message:
            "Remember to return your borrowed resource by the agreed return date.",
        createdAt: "2026-10-09T09:00:00",
        isRead: true,
    },
];

type Filter = "all" | "unread" | "read";

export default function NotificationsPage() {
    const [notifications, setNotifications] =
        useState<Notification[]>(initialNotifications);

    const [filter, setFilter] = useState<Filter>("all");

    const [selectedNotification, setSelectedNotification] =
        useState<Notification | null>(null);

    const totalCount = notifications.length;

    const unreadCount = notifications.filter(
        (notification) => !notification.isRead
    ).length;

    const filteredNotifications = notifications.filter((notification) => {
        if (filter === "unread") {
            return !notification.isRead;
        }

        if (filter === "read") {
            return notification.isRead;
        }

        return true;
    });

    function openNotification(notification: Notification) {
        const updatedNotification = {
            ...notification,
            isRead: true,
        };

        setNotifications((previousNotifications) =>
            previousNotifications.map((item) =>
                item.id === notification.id ? updatedNotification : item
            )
        );

        setSelectedNotification(updatedNotification);
    }

    function deleteNotification(id: number) {
        setNotifications((previousNotifications) =>
            previousNotifications.filter((notification) => notification.id !== id)
        );

        setSelectedNotification((selected) =>
            selected?.id === id ? null : selected
        );
    }

    function formatDate(date: string) {
        return new Date(date).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
        });
    }

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-8">
            <div className="mx-auto max-w-5xl">
                <header className="mb-8">
                    <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
                        Resource Tracker
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Notifications
                    </h1>

                    <p className="mt-2 text-slate-600">
                        View and manage your notifications.
                    </p>
                </header>

                <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Total Notifications
                        </p>

                        <p className="mt-2 text-3xl font-bold">{totalCount}</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Unread Notifications
                        </p>

                        <p className="mt-2 text-3xl font-bold text-blue-600">
                            {unreadCount}
                        </p>
                    </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Your notifications</h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Select a notification to view its details.
                            </p>
                        </div>

                        <div
                            className="flex flex-wrap gap-2"
                            aria-label="Filter notifications"
                        >
                            {(["all", "unread", "read"] as Filter[]).map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setFilter(item)}
                                    aria-pressed={filter === item}
                                    className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition ${filter === item
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                        }`}
                                >
                                    {item === "all"
                                        ? "All"
                                        : item === "unread"
                                            ? "Unread"
                                            : "Read"}
                                </button>
                            ))}
                        </div>
                    </div>

                    {filteredNotifications.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                            <h3 className="font-semibold">No notifications found</h3>

                            <p className="mt-2 text-sm text-slate-500">
                                There are no notifications in this category.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {filteredNotifications.map((notification) => (
                                <li
                                    key={notification.id}
                                    className={`flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-start ${!notification.isRead ? "bg-blue-50/50" : ""
                                        }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => openNotification(notification)}
                                        className="flex min-w-0 flex-1 gap-3 text-left"
                                    >
                                        <span
                                            className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${notification.isRead ? "bg-slate-300" : "bg-blue-600"
                                                }`}
                                            aria-label={
                                                notification.isRead ? "Read" : "Unread"
                                            }
                                        />

                                        <span className="min-w-0 flex-1">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold">
                                                    {notification.title}
                                                </span>

                                                <span
                                                    className={`rounded-full px-2 py-1 text-xs font-medium ${notification.isRead
                                                            ? "bg-slate-100 text-slate-600"
                                                            : "bg-blue-100 text-blue-700"
                                                        }`}
                                                >
                                                    {notification.isRead ? "Read" : "Unread"}
                                                </span>
                                            </span>

                                            <span className="mt-2 block text-sm leading-6 text-slate-600">
                                                {notification.message}
                                            </span>

                                            <span className="mt-2 block text-xs text-slate-400">
                                                {formatDate(notification.createdAt)}
                                            </span>
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => deleteNotification(notification.id)}
                                        aria-label={`Delete ${notification.title}`}
                                        className="self-start rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 sm:self-center"
                                    >
                                        Delete
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {selectedNotification && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setSelectedNotification(null);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="notification-title"
                            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <p className="mb-2 text-sm font-medium text-blue-600">
                                        Notification details
                                    </p>

                                    <h2
                                        id="notification-title"
                                        className="text-xl font-bold"
                                    >
                                        {selectedNotification.title}
                                    </h2>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedNotification(null)}
                                    aria-label="Close notification"
                                    className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
                                >
                                    &times;
                                </button>
                            </div>

                            <p className="mt-5 leading-7 text-slate-600">
                                {selectedNotification.message}
                            </p>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                <div>
                                    <p className="text-xs text-slate-500">
                                        {formatDate(selectedNotification.createdAt)}
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-green-700">
                                        Read
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedNotification(null)}
                                    className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
                                >
                                    Close
                                </button>
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </main>
    );
}