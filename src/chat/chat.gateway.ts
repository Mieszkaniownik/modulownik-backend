import { Server, Socket } from "socket.io";

import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";

import { ChatService } from "./chat.service";
import { SendMessageDto } from "./dto";

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: "*",
  },
  namespace: "/chat",
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets = new Map<string, Set<string>>();

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth.token as string;
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token) as { sub: string };
      const userId = payload.sub;
      client.userId = userId;

      // Track user's socket connections
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)?.add(client.id);

      // Join user's chat rooms
      const chats = await this.chatService.getUserChats(userId);
      for (const chat of chats) {
        void client.join(`chat:${chat.id}`);
      }

      console.log(`User ${client.userId} connected`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.userSockets.get(client.userId)?.delete(client.id);
      if (this.userSockets.get(client.userId)?.size === 0) {
        this.userSockets.delete(client.userId);
      }
      console.log(`User ${client.userId} disconnected`);
    }
  }

  @SubscribeMessage("sendMessage")
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: SendMessageDto,
  ) {
    if (!client.userId) {
      return { error: "Unauthorized" };
    }

    try {
      const message = await this.chatService.sendMessage(client.userId, dto);

      // Broadcast to all participants in the chat room
      this.server.to(`chat:${dto.chatId}`).emit("newMessage", message);

      return { success: true, message };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  @SubscribeMessage("markRead")
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) {
      return { error: "Unauthorized" };
    }

    try {
      await this.chatService.markAsRead(data.chatId, client.userId);
      return { success: true };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  @SubscribeMessage("typing")
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string; isTyping: boolean },
  ) {
    if (!client.userId) {
      return;
    }

    // Broadcast typing status to other participants
    client.to(`chat:${data.chatId}`).emit("userTyping", {
      userId: client.userId,
      chatId: data.chatId,
      isTyping: data.isTyping,
    });
  }

  @SubscribeMessage("joinChat")
  async handleJoinChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) {
      return { error: "Unauthorized" };
    }

    try {
      // Verify user is participant
      await this.chatService.getChatById(data.chatId, client.userId);
      await client.join(`chat:${data.chatId}`);
      return { success: true };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  // Utility method to send notifications
  sendNotification(userId: string, notification: Record<string, unknown>) {
    const userSocketIds = this.userSockets.get(userId);
    if (userSocketIds) {
      for (const socketId of userSocketIds) {
        this.server.to(socketId).emit("notification", notification);
      }
    }
  }

  // Check if user is online
  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId);
  }
}
