import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { CurrentUser } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { ChatService } from "./chat.service";
import { CreateChatDto, MarkReadDto, SendMessageDto } from "./dto";

@Controller("chats")
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post()
  async createChat(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateChatDto,
  ) {
    return this.chatService.createChat(user.userId, dto);
  }

  @Get()
  async getUserChats(@CurrentUser() user: { userId: string }) {
    return this.chatService.getUserChats(user.userId);
  }

  @Get("unread")
  async getUnreadCount(@CurrentUser() user: { userId: string }) {
    return this.chatService.getUnreadCount(user.userId);
  }

  @Get(":id")
  async getChatById(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.chatService.getChatById(id, user.userId);
  }

  @Get(":id/messages")
  async getChatMessages(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string,
  ) {
    return this.chatService.getChatMessages(
      id,
      user.userId,
      cursor,
      limit ? Number.parseInt(limit, 10) : 50,
    );
  }

  @Post("messages")
  async sendMessage(
    @CurrentUser() user: { userId: string },
    @Body() dto: SendMessageDto,
  ) {
    return this.chatService.sendMessage(user.userId, dto);
  }

  @Post("read")
  async markAsRead(
    @CurrentUser() user: { userId: string },
    @Body() dto: MarkReadDto,
  ) {
    return this.chatService.markAsRead(dto.chatId, user.userId);
  }
}
