"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Notification } from "../types/notification";
import { notificationService } from "../services/NotificationService";

type Filter = "all" | "unread" | "read";

interface PendingDelete {
  notification: Notification;
  index: number;
  timeoutId: ReturnType<typeof setTimeout>;
}

// How long the user has to undo a delete (in milliseconds).
const UNDO_WINDOW_MS = 6000;
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  // The notification that was just deleted and can still be restored.
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null
  );
  const pendingDeleteRef = useRef<PendingDelete | null>(null);

  function updatePendingDelete(value: PendingDelete | null) {
    pendingDeleteRef.current = value;
    setPendingDelete(value);
  }

  const loadNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getAll();
      setNotifications(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const retryLoadingNotifications = useCallback(() => {
    setLoading(true);
    setError("");
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    let active = true;

    async function fetchNotifications() {
      try {
        const data = await notificationService.getAll();
        if (active) {
          setNotifications(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load notifications."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchNotifications();
    return () => {
      active = false;
    };
  }, []);

  // If the user leaves the page while an undo is pending, finish the delete.
  useEffect(() => {
    return () => {
      const pending = pendingDeleteRef.current;
      if (pending) {
        clearTimeout(pending.timeoutId);
        void notificationService.delete(pending.notification.id);
      }
    };
  }, []);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const totalCount = notifications.length;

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
      // Restore the unread state if the update fails.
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

  async function markAllAsRead() {
    if (unreadCount === 0) return;

    setActionError("");
    setMarkingAll(true);

    const previousNotifications = notifications;
    const previousSelected = selectedNotification;

    // Update the interface immediately.
    setNotifications((current) =>
      current.map((item) => ({ ...item, isRead: true }))
    );

    setSelectedNotification((current) =>
      current ? { ...current, isRead: true } : current
    );

    try {
      await Promise.all(
        notifications
          .filter((notification) => !notification.isRead)
          .map((notification) =>
            notificationService.markAsRead(notification.id)
          )
      );
    } catch (err) {
      // Restore everything if the update fails.
      setNotifications(previousNotifications);
      setSelectedNotification(previousSelected);

      setActionError(
        err instanceof Error
          ? `Could not mark all as read: ${err.message}`
          : "Could not mark all as read."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  // Permanently deletes a notification after the undo window has passed.
  async function commitDelete(pending: PendingDelete) {
    try {
      await notificationService.delete(pending.notification.id);
    } catch (err) {
      // Put the notification back if the delete fails.
      setNotifications((current) => {
        const next = [...current];
        next.splice(Math.min(pending.index, next.length), 0, pending.notification);
        return next;
      });

      setActionError(
        err instanceof Error
          ? `Could not delete notification: ${err.message}`
          : "Could not delete notification."
      );
    }
  }

  function deleteNotification(id: Notification["id"]) {
    setActionError("");

    // Only one undo is available at a time, so finish the previous delete.
    const previous = pendingDeleteRef.current;
    if (previous) {
      clearTimeout(previous.timeoutId);
      updatePendingDelete(null);
      void commitDelete(previous);
    }

    const index = notifications.findIndex((item) => item.id === id);
    if (index === -1) return;

    const notification = notifications[index];

    // Remove it from the list immediately.
    setNotifications((current) => current.filter((item) => item.id !== id));

    if (selectedNotification?.id === id) {
      setSelectedNotification(null);
    }

    const timeoutId = setTimeout(() => {
      const pending = pendingDeleteRef.current;
      if (pending && pending.notification.id === id) {
        updatePendingDelete(null);
        void commitDelete(pending);
      }
    }, UNDO_WINDOW_MS);

    updatePendingDelete({ notification, index, timeoutId });
  }

  function undoDelete() {
    const pending = pendingDeleteRef.current;
    if (!pending) return;

    clearTimeout(pending.timeoutId);
    updatePendingDelete(null);

    // Put the notification back in its original position.
    setNotifications((current) => {
      const next = [...current];
      next.splice(Math.min(pending.index, next.length), 0, pending.notification);
      return next;
    });
  }

  function dismissUndo() {
    const pending = pendingDeleteRef.current;
    if (!pending) return;

    clearTimeout(pending.timeoutId);
    updatePendingDelete(null);
    void commitDelete(pending);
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
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-highlight">
            Resource Tracker
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Notifications
          </h1>

          <p className="mt-2 text-muted-foreground">
            View and manage your notifications.
          </p>
        </header>

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">
              Total Notifications
            </p>
            {loading ? (
              <div
                aria-hidden="true"
                className="mt-3 h-8 w-14 animate-pulse rounded bg-surface-variant"
              />
            ) : (
              <p className="mt-2 text-3xl font-bold">{totalCount}</p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">
              Unread Notifications
            </p>
            {loading ? (
              <div
                aria-hidden="true"
                className="mt-3 h-8 w-14 animate-pulse rounded bg-surface-variant"
              />
            ) : (
              <p className="mt-2 text-3xl font-bold text-highlight">
                {unreadCount}
              </p>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Your notifications</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a notification to view its details.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                    className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition ${
                      filter === item
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-variant text-foreground hover:opacity-80"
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

              <button
                type="button"
                onClick={() => void markAllAsRead()}
                disabled={unreadCount === 0 || markingAll}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-variant disabled:cursor-not-allowed disabled:opacity-50"
              >
                {markingAll ? "Marking..." : "Mark all as read"}
              </button>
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
            <div role="status" aria-label="Loading notifications">
              <span className="sr-only">Loading notifications...</span>
              <ul aria-hidden="true" className="divide-y divide-border">
                {[0, 1, 2].map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 p-5"
                  >
                    <span className="mt-1 h-3 w-3 shrink-0 animate-pulse rounded-full bg-surface-variant" />
                    <span className="flex-1 space-y-3">
                      <span className="flex items-center gap-2">
                        <span className="block h-4 w-1/3 animate-pulse rounded bg-surface-variant" />
                        <span className="block h-5 w-14 animate-pulse rounded-full bg-surface-variant" />
                      </span>
                      <span className="block h-4 w-full animate-pulse rounded bg-surface-variant" />
                      <span className="block h-3 w-24 animate-pulse rounded bg-surface-variant" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <p className="text-red-600" role="alert">
                {error}
              </p>

              <button
                type="button"
                onClick={retryLoadingNotifications}
                className="mt-4 rounded-lg bg-accent px-4 py-2 text-accent-foreground hover:opacity-90"
              >
                Try again
              </button>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <h3 className="font-semibold">No notifications found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                There are no notifications in this category.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filteredNotifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`flex flex-col gap-4 p-5 transition hover:bg-surface-variant sm:flex-row sm:items-start ${
                    !notification.isRead ? "bg-highlight/10" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void openNotification(notification)}
                    className="flex min-w-0 flex-1 gap-3 text-left"
                  >
                    <span
                      className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                        notification.isRead ? "bg-border" : "bg-highlight"
                      }`}
                      aria-hidden="true"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          {notification.title}
                        </span>

                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            notification.isRead
                              ? "bg-surface-variant text-muted-foreground"
                              : "bg-highlight/15 text-foreground"
                          }`}
                        >
                          {notification.isRead ? "Read" : "Unread"}
                        </span>
                      </span>

                      <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                        {notification.message}
                      </span>

                      <span className="mt-2 block text-xs text-muted-foreground">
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4"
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
              className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium text-highlight">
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
                  className="rounded-lg px-3 py-1 text-xl text-muted-foreground hover:bg-surface-variant"
                >
                  &times;
                </button>
              </div>

              <p className="mt-5 leading-7 text-muted-foreground">
                {selectedNotification.message}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(selectedNotification.createdAt)}
                  </p>

                  <p className="mt-1 text-sm font-medium text-highlight">
                    {selectedNotification.isRead ? "Read" : "Unread"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedNotification(null)}
                  className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground hover:opacity-90"
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}

        {pendingDelete && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-md items-center justify-between gap-4 rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
          >
            <p className="min-w-0 flex-1 truncate">
              Deleted &ldquo;{pendingDelete.notification.title}&rdquo;
            </p>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={undoDelete}
                className="rounded-lg px-3 py-1 font-semibold text-highlight hover:bg-primary/80"
              >
                Undo
              </button>

              <button
                type="button"
                onClick={dismissUndo}
                aria-label="Dismiss"
                className="rounded-lg px-2 py-1 text-lg text-primary-foreground/70 hover:bg-primary/80"
              >
                &times;
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
