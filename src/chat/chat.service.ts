import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { CreateChatDto, SendMessageDto } from "./dto";

@Injectable()
export class ChatService {
  constructor(private readonly database: DatabaseService) {}

  async createChat(userId: string, dto: CreateChatDto) {
    // Ensure creator is included in participants
    const participantIds = [...new Set([userId, ...dto.participantIds])];

    // For direct chats (2 people), check if chat already exists
    if (!dto.isGroup && participantIds.length === 2) {
      const existingChat = await this.database.chat.findFirst({
        where: {
          isGroup: false,
          AND: participantIds.map((id) => ({
            participants: { some: { userId: id } },
          })),
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  nickname: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
      });

      if (existingChat) {
        return existingChat;
      }
    }

    return this.database.chat.create({
      data: {
        name: dto.name,
        isGroup: dto.isGroup || false,
        participants: {
          create: participantIds.map((id, index) => ({
            userId: id,
            isAdmin: index === 0, // First participant (creator) is admin
          })),
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async getUserChats(userId: string) {
    return this.database.chat.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            content: true,
            createdAt: true,
            senderId: true,
          },
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async getChatById(chatId: string, userId: string) {
    const chat = await this.database.chat.findUnique({
      where: { id: chatId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!chat) {
      throw new NotFoundException("Chat not found");
    }

    // Check if user is a participant
    const isParticipant = chat.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      throw new ForbiddenException("You are not a participant of this chat");
    }

    return chat;
  }

  async getChatMessages(
    chatId: string,
    userId: string,
    cursor?: string,
    limit = 50,
  ) {
    // Verify user is participant
    await this.getChatById(chatId, userId);

    const where: Record<string, unknown> = { chatId };
    if (cursor) {
      where.createdAt = { lt: new Date(cursor) };
    }

    const messages = await this.database.message.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    return {
      messages: messages.reverse(),
      nextCursor:
        messages.length === limit ? messages[0].createdAt.toISOString() : null,
    };
  }

  async sendMessage(senderId: string, dto: SendMessageDto) {
    // Verify sender is participant
    await this.getChatById(dto.chatId, senderId);

    const message = await this.database.message.create({
      data: {
        content: dto.content,
        imageUrl: dto.imageUrl,
        chatId: dto.chatId,
        senderId,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Update chat's updatedAt
    await this.database.chat.update({
      where: { id: dto.chatId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async markAsRead(chatId: string, userId: string) {
    await this.getChatById(chatId, userId);

    // Update participant's lastReadAt
    await this.database.chatParticipant.updateMany({
      where: { chatId, userId },
      data: { lastReadAt: new Date() },
    });

    // Mark messages as read
    await this.database.message.updateMany({
      where: { chatId, senderId: { not: userId }, isRead: false },
      data: { isRead: true },
    });

    return { success: true };
  }

  async getUnreadCount(userId: string) {
    const participations = await this.database.chatParticipant.findMany({
      where: { userId },
      select: {
        chatId: true,
        lastReadAt: true,
      },
    });

    let totalUnread = 0;

    for (const participation of participations) {
      const unreadCount = await this.database.message.count({
        where: {
          chatId: participation.chatId,
          senderId: { not: userId },
          createdAt: participation.lastReadAt
            ? { gt: participation.lastReadAt }
            : undefined,
        },
      });
      totalUnread += unreadCount;
    }

    return { unreadCount: totalUnread };
  }
}
