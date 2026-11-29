import { ReportStatus } from "@prisma/client";

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { CreateReportDto } from "./dto";

const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  nickname: true,
  isAdmin: true,
  isBanned: true,
  isVerified: true,
  createdAt: true,
};

@Injectable()
export class AdminService {
  constructor(private readonly db: DatabaseService) {}

  async getStats() {
    const [users, posts, marketItems, pendingReports] = await Promise.all([
      this.db.user.count(),
      this.db.post.count(),
      this.db.marketItem.count(),
      this.db.report.count({ where: { status: ReportStatus.PENDING } }),
    ]);
    return { users, posts, marketItems, pendingReports };
  }

  async listUsers(search?: string, take = 50, skip = 0) {
    const where =
      search && search.trim().length > 0
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" as const } },
              {
                firstName: { contains: search, mode: "insensitive" as const },
              },
              { lastName: { contains: search, mode: "insensitive" as const } },
              { nickname: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {};
    const [items, total] = await Promise.all([
      this.db.user.findMany({
        where,
        select: userSelect,
        orderBy: { createdAt: "desc" },
        take,
        skip,
      }),
      this.db.user.count({ where }),
    ]);
    return { items, total };
  }

  async setBan(userId: string, banned: boolean) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    if (user.isAdmin && banned) {
      throw new BadRequestException("Cannot ban an admin");
    }
    return this.db.user.update({
      where: { id: userId },
      data: { isBanned: banned },
      select: userSelect,
    });
  }

  async listReports(status?: ReportStatus) {
    return this.db.report.findMany({
      where: status ? { status } : undefined,
      include: {
        author: { select: userSelect },
        reportedUser: { select: userSelect },
        post: { select: { id: true, title: true, content: true } },
        comment: { select: { id: true, content: true } },
        message: { select: { id: true, content: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async updateReport(id: string, status: ReportStatus) {
    const report = await this.db.report.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException("Report not found");
    }
    return this.db.report.update({ where: { id }, data: { status } });
  }

  async deletePost(id: string) {
    const post = await this.db.post.findUnique({ where: { id } });
    if (!post) {
      throw new NotFoundException("Post not found");
    }
    await this.db.post.delete({ where: { id } });
    return { deleted: true };
  }

  async deleteComment(id: string) {
    const comment = await this.db.comment.findUnique({ where: { id } });
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    await this.db.comment.delete({ where: { id } });
    return { deleted: true };
  }

  async deleteMessage(id: string) {
    const message = await this.db.message.findUnique({ where: { id } });
    if (!message) {
      throw new NotFoundException("Message not found");
    }
    await this.db.message.delete({ where: { id } });
    return { deleted: true };
  }

  async deleteMarketItem(id: string) {
    const item = await this.db.marketItem.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException("Listing not found");
    }
    await this.db.marketItem.delete({ where: { id } });
    return { deleted: true };
  }

  async createReport(authorId: string, data: CreateReportDto) {
    return this.db.report.create({
      data: {
        authorId,
        reason: data.reason,
        description: data.description,
        reportedUserId: data.reportedUserId,
        postId: data.postId,
        commentId: data.commentId,
        messageId: data.messageId,
      },
    });
  }

  async listMyReports(authorId: string) {
    return this.db.report.findMany({
      where: { authorId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }
}
