import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";

import { CurrentUser } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { NotificationsService } from "./notifications.service";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get("unread")
  async getUnreadCount(@CurrentUser() user: { userId: string }) {
    return this.notificationsService.getUnreadCount(user.userId);
  }

  @Get()
  async getNotifications(
    @CurrentUser() user: { userId: string },
    @Query("limit") limit?: string,
    @Query("cursor") cursor?: string,
  ) {
    return this.notificationsService.getNotifications(
      user.userId,
      limit ? Number.parseInt(limit, 10) : 20,
      cursor,
    );
  }

  @Patch(":id/read")
  async markAsRead(
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
  ) {
    await this.notificationsService.markAsRead(user.userId, id);
    return { success: true };
  }

  @Patch("read-all")
  async markAllAsRead(@CurrentUser() user: { userId: string }) {
    await this.notificationsService.markAllAsRead(user.userId);
    return { success: true };
  }

  @Delete(":id")
  async deleteNotification(
    @CurrentUser() user: { userId: string },
    @Param("id") id: string,
  ) {
    await this.notificationsService.deleteNotification(user.userId, id);
    return { success: true };
  }
}
