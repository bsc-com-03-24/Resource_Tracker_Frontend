
import type { Notification } from "../types/notification";

const API_URL = "/api/notifications";

interface BackendNotification {
  id?: number | string;
  notificationId?: number | string;
  title?: string;
  message?: string;
  description?: string;
  isRead?: boolean;
  status?: string;
  createdAt?: string;
  created_at?: string;
}

function mapNotification(item: BackendNotification): Notification {
  return {
    id: item.id ?? item.notificationId ?? "",
    title: item.title ?? "Notification",
    message: item.message ?? item.description ?? "",
    isRead: item.isRead ?? item.status === "READ",
    createdAt: item.createdAt ?? item.created_at ?? "",
  };
}

async function request(
  url: string,
  options?: RequestInit
): Promise<unknown> {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...options?.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      (data as { message?: string } | null)?.message ??
        `Notification request failed (${response.status})`
    );
  }

  return data;
}

export const notificationService = {
  async getAll(): Promise<Notification[]> {
    const data = await request(API_URL);

    let items: BackendNotification[];

    if (Array.isArray(data)) {
      items = data;
    } else {
      const result = data as {
        content?: BackendNotification[];
        notifications?: BackendNotification[];
        data?: BackendNotification[] | {
          content?: BackendNotification[];
          notifications?: BackendNotification[];
        };
      };

      items =
        result.notifications ??
        result.content ??
        (Array.isArray(result.data)
          ? result.data
          : result.data?.notifications ?? result.data?.content) ??
        [];
    }

    return items.map(mapNotification);
  },

  async markAsRead(id: Notification["id"]): Promise<void> {
    await request(API_URL, {
      method: "PATCH",
      body: JSON.stringify({
        ids: [id],
        status: "READ",
      }),
    });
  },

  async markAllAsRead(): Promise<void> {
    await request(API_URL, {
      method: "PATCH",
      body: JSON.stringify({
        all: true,
        status: "READ",
      }),
    });
  },

  async delete(id: Notification["id"]): Promise<void> {
    throw new Error(
      `Deleting notification ${id} is not yet supported by the backend.`
    );
  },
};
