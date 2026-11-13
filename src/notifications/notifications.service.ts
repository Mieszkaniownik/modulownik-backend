import { Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

@Injectable()
export class NotificationsService {
  constructor(private database: DatabaseService) {}

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.database.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });
    return { count };
  }

  async getNotifications(userId: string, limit = 20, cursor?: string) {
    const notifications = await this.database.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
    });

    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, -1) : notifications;
    const nextCursor = hasMore ? items[items.length - 1]?.id : null;

    return {
      notifications: items,
      nextCursor,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    return this.database.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.database.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: { isRead: true },
    });
  }

  async deleteNotification(userId: string, notificationId: string) {
    return this.database.notification.deleteMany({
      where: {
        id: notificationId,
        userId,
      },
    });
  }
}
