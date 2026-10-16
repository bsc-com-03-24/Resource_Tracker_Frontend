"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { notificationService } from "../services/NotificationService";

import type { Notification } from "../types/notification";

type Filter = "all" | "unread" | "read";

export default function NotificationsPage() {

    const [notifications, setNotifications] = useState<Notification[]>([]);

    const [filter, setFilter] = useState<Filter>("all");

    const [selectedNotification, setSelectedNotification] =

        useState<Notification | null>(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [actionError, setActionError] = useState("");

    const [deletingId, setDeletingId] = useState<string | number | null>(null);
    const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
    const [markingReadId, setMarkingReadId] = useState<string | number | null>(null);

    const loadNotifications = useCallback(async () => {

        setLoading(true);

        setError("");

        try {

            const data = await notificationService.getAll();

            setNotifications(data);

        } catch (err) {

            setError(

                err instanceof Error

                    ? err.message

                    : "Unable to load notifications."

            );

        } finally {

            setLoading(false);

        }

    }, []);

    useEffect(() => {
        let cancelled = false;

        notificationService.getAll().then((data) => {
            if (!cancelled) {
                setNotifications(data);
            }
        }).catch((err: unknown) => {
            if (!cancelled) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load notifications."
                );
            }
        }).finally(() => {
            if (!cancelled) {
                setLoading(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, []);

    const unreadCount = notifications.filter(

        (notification) => !notification.isRead

    ).length;

    const totalCount = notifications.length;

    async function markAllAsRead() {
        const unreadNotifications = notifications.filter(
            (notification) => !notification.isRead
        );

        if (unreadNotifications.length === 0 || isMarkingAllRead) {
            return;
        }

        const previousNotifications = notifications;
        const previousSelectedNotification = selectedNotification;

        setActionError("");
        setIsMarkingAllRead(true);

        // Update the page immediately while the requests are running.
        setNotifications((current) =>
            current.map((notification) => ({
                ...notification,
                isRead: true,
            }))
        );

        setSelectedNotification((current) =>
            current ? { ...current, isRead: true } : current
        );

        try {
            await Promise.all(
                unreadNotifications.map((notification) =>
                    notificationService.markAsRead(notification.id)
                )
            );
        } catch (err) {
            // Restore the previous state if any request fails.
            setNotifications(previousNotifications);
            setSelectedNotification(previousSelectedNotification);

            setActionError(
                err instanceof Error
                    ? `Could not mark all notifications as read: ${err.message}`
                    : "Could not mark all notifications as read."
            );
        } finally {
            setIsMarkingAllRead(false);
        }
    }

    const filteredNotifications = useMemo(() => {

        return notifications.filter((notification) => {

            if (filter === "unread") {

                return !notification.isRead;

            }

            if (filter === "read") {

                return notification.isRead;

            }

            return true;

        });

    }, [notifications, filter]);

    async function openNotification(notification: Notification) {

        setActionError("");

        setSelectedNotification(notification);

        if (notification.isRead) {

            return;

        }

        // Update the interface immediately.

        setNotifications((current) =>

            current.map((item) =>

                item.id === notification.id ? { ...item, isRead: true } : item

            )

        );

        setSelectedNotification({ ...notification, isRead: true });

        try {

            await notificationService.markAsRead(notification.id);

        } catch (err) {

            // Restore the unread state if the backend update fails.

            setNotifications((current) =>

                current.map((item) =>

                    item.id === notification.id ? { ...item, isRead: false } : item

                )

            );

            setSelectedNotification((current) =>

                current?.id === notification.id

                    ? { ...current, isRead: false }

                    : current

            );

            setActionError(

                err instanceof Error

                    ? `Could not mark notification as read: ${err.message}`

                    : "Could not mark notification as read."

            );

        }

    }

    async function markNotificationAsRead(notification: Notification) {
        if (notification.isRead || markingReadId === notification.id) {
            return;
        }

        setActionError("");
        setMarkingReadId(notification.id);

        // Update the page immediately so the user sees the status change.
        setNotifications((current) =>
            current.map((item) =>
                item.id === notification.id ? { ...item, isRead: true } : item
            )
        );

        setSelectedNotification((current) =>
            current?.id === notification.id ? { ...current, isRead: true } : current
        );

        try {
            await notificationService.markAsRead(notification.id);
        } catch (err) {
            // Restore the unread status if the server update fails.
            setNotifications((current) =>
                current.map((item) =>
                    item.id === notification.id ? { ...item, isRead: false } : item
                )
            );

            setSelectedNotification((current) =>
                current?.id === notification.id ? { ...current, isRead: false } : current
            );

            setActionError(
                err instanceof Error
                    ? `Could not mark notification as read: ${err.message}`
                    : "Could not mark notification as read."
            );
        } finally {
            setMarkingReadId(null);
        }
    }

    async function deleteNotification(id: Notification["id"]) {

        setActionError("");

        const previousNotifications = notifications;

        const previousSelected = selectedNotification;

        setDeletingId(id);

        // Update the interface immediately.

        setNotifications((current) =>

            current.filter((notification) => notification.id !== id)

        );

        if (selectedNotification?.id === id) {

            setSelectedNotification(null);

        }

        try {

            await notificationService.delete(id);

        } catch (err) {

            // Restore the notification if deletion fails.

            setNotifications(previousNotifications);

            setSelectedNotification(previousSelected);

            setActionError(

                err instanceof Error

                    ? `Could not delete notification: ${err.message}`

                    : "Could not delete notification."

            );

        } finally {

            setDeletingId(null);

        }

    }

    function formatDate(date: string) {

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {

            return date;

        }

        return parsedDate.toLocaleString([], {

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
                    <button
                        type="button"
                        onClick={() => void markAllAsRead()}
                        disabled={unreadCount === 0 || isMarkingAllRead || loading}
                        className="mt-4 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isMarkingAllRead ? "Marking as read..." : "Mark All as Read"}
                    </button>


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

                    {actionError && (

                        <div

                            role="alert"

                            className="m-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"

                        >

                            {actionError}

                        </div>

                    )}

                    {loading ? (

                        <p className="p-10 text-center text-slate-500" role="status">

                            Loading notifications...

                        </p>

                    ) : error ? (

                        <div className="p-10 text-center">

                            <p className="text-red-600" role="alert">

                                {error}

                            </p>

                            <button

                                type="button"

                                onClick={() => void loadNotifications()}

                                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"

                            >

                                Try again

                            </button>

                        </div>

                    ) : filteredNotifications.length === 0 ? (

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

                                        onClick={() => void openNotification(notification)}

                                        className="flex min-w-0 flex-1 gap-3 text-left"

                                    >

                                        <span

                                            className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${notification.isRead ? "bg-slate-300" : "bg-blue-600"

                                                }`}

                                            aria-hidden="true"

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

                                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                                        <button
                                            type="button"
                                            onClick={() => void markNotificationAsRead(notification)}
                                            disabled={notification.isRead || markingReadId === notification.id || isMarkingAllRead}
                                            aria-label={`Mark ${notification.title} as read`}
                                            className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {markingReadId === notification.id
                                                ? "Marking..."
                                                : notification.isRead
                                                  ? "Already read"
                                                  : "Mark as Read"}
                                        </button>

                                        <button

                                        type="button"

                                        onClick={() => void deleteNotification(notification.id)}

                                        disabled={deletingId === notification.id}

                                        aria-label={`Delete ${notification.title}`}

                                        className="self-start rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"

                                    >

                                        {deletingId === notification.id ? "Deleting..." : "Delete"}

                                        </button>
                                    </div>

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

                                    <h2 id="notification-title" className="text-xl font-bold">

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

                                        {selectedNotification.isRead ? "Read" : "Unread"}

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
