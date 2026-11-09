
import type { Notification } from "../types/notification";

let mockNotifications: Notification[] = [
    {
        id: 1,
        title: "Low stock alert",
        message: "Printer paper is running low in Storage Room A.",
        isRead: false,
        createdAt: new Date().toISOString(),
    },
    {
        id: 2,
        title: "Booking approved",
        message: "Your request for the conference room was approved.",
        isRead: false,
        createdAt: new Date().toISOString(),
    },
    {
        id: 3,
        title: "Maintenance complete",
        message: "The projector in Room 4 has been repaired.",
        isRead: true,
        createdAt: new Date().toISOString(),
    },
    {
        id: 4,
        title: "New resource added",
        message: "A new printer has been added to the office.",
        isRead: false,
        createdAt: new Date().toISOString(),
    },
    {
        id: 5,
        title: "Resource request denied",
        message: "Your request for the 3D printer was denied.",
        isRead: true,
        createdAt: new Date().toISOString(),
    },
    {
        id: 6,
        title: "System update available",
        message: "A new update is available for the resource tracking system.",
        isRead: false,
        createdAt: new Date().toISOString(),
    },
];

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export const notificationService = {
    async getAll(): Promise<Notification[]> {
        await delay();
        return mockNotifications.map((n) => ({ ...n }));
    },

    async markAsRead(id: Notification["id"]): Promise<void> {
        await delay();
        mockNotifications = mockNotifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
        );
    },

    async delete(id: Notification["id"]): Promise<void> {
        await delay();
        mockNotifications = mockNotifications.filter((n) => n.id !== id);
    },
};