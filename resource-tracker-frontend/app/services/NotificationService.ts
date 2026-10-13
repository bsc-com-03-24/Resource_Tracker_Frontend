import type { Notification } from "@/types/notification";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function getApiUrl(): string {
  if (!API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not configured. Add it to .env.local."
    );
  }

  return API_URL.replace(/\/+$/, "");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await response.text();

    throw new Error(
      message || `Request failed with status ${response.status}`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const notificationService = {
  getAll(): Promise<Notification[]> {
    return request<Notification[]>("/notifications");
  },

  markAsRead(id: Notification["id"]): Promise<void> {
    return request<void>(`/notifications/${encodeURIComponent(String(id))}/read`, {
      method: "PATCH",
    });
  },

  delete(id: Notification["id"]): Promise<void> {
    return request<void>(
      `/notifications/${encodeURIComponent(String(id))}`,
      {
        method: "DELETE",
      }
    );
  },
};