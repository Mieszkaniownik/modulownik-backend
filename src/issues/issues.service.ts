import { Prisma } from "@prisma/client";

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateIssueCommentDto,
  CreateIssueDto,
  IssueQueryDto,
  IssueStatus,
  UpdateIssueDto,
  UpdateIssueStatusDto,
} from "./dto";

@Injectable()
export class IssuesService {
  constructor(
    private database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createIssue(userId: string, dto: CreateIssueDto) {
    await this.membership.assertUserInLocation(userId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
      floorId: dto.floorId,
    });

    return this.database.issue.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        priority: dto.priority || "MEDIUM",
        imageUrls: dto.imageUrls || [],
        location: dto.location,
        isAnonymous: dto.isAnonymous || false,
        campusId: dto.campusId,
        dormId: dto.dormId,
        floorId: dto.floorId,
        authorId: userId,
      },
      include: this.getIssueInclude(),
    });
  }

  async getIssues(query: IssueQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.IssueWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.dormId) {
      where.dormId = query.dormId;
    }

    if (query.floorId) {
      where.floorId = query.floorId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const orderBy:
      | Prisma.IssueOrderByWithRelationInput
      | Prisma.IssueOrderByWithRelationInput[] =
      query.sortBy === "upvotes"
        ? { upvotes: "desc" }
        : query.sortBy === "priority"
          ? [{ priority: "desc" }, { createdAt: "desc" }]
          : { createdAt: "desc" };

    const issues = await this.database.issue.findMany({
      where,
      take: limit,
      orderBy,
      include: this.getIssueInclude(),
    });

    return {
      issues,
      nextCursor:
        issues.length === limit ? issues.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getIssueById(id: string) {
    const issue = await this.database.issue.findUnique({
      where: { id },
      include: {
        ...this.getIssueInclude(),
        comments: {
          include: {
            author: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
                isAdmin: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    return issue;
  }

  async getMyIssues(userId: string) {
    return this.database.issue.findMany({
      where: { authorId: userId },
      include: this.getIssueInclude(),
      orderBy: { createdAt: "desc" },
    });
  }

  async updateIssue(userId: string, issueId: string, dto: UpdateIssueDto) {
    const issue = await this.database.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    if (issue.authorId !== userId) {
      throw new ForbiddenException("You can only update your own issues");
    }

    return this.database.issue.update({
      where: { id: issueId },
      data: dto,
      include: this.getIssueInclude(),
    });
  }

  async updateIssueStatus(
    userId: string,
    issueId: string,
    dto: UpdateIssueStatusDto,
  ) {
    const issue = await this.database.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    const user = await this.database.user.findUnique({
      where: { id: userId },
    });

    if (!user?.isAdmin && issue.authorId !== userId) {
      throw new ForbiddenException(
        "Only admins or issue authors can update status",
      );
    }

    const data: Prisma.IssueUncheckedUpdateInput = { status: dto.status };
    if (dto.status === IssueStatus.RESOLVED) {
      data.resolvedAt = new Date();
    }

    return this.database.issue.update({
      where: { id: issueId },
      data,
      include: this.getIssueInclude(),
    });
  }

  async upvoteIssue(userId: string, issueId: string) {
    const issue = await this.database.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    const existingVote = await this.database.issueVote.findUnique({
      where: {
        issueId_userId: { issueId, userId },
      },
    });

    if (existingVote) {
      await this.database.issueVote.delete({
        where: { id: existingVote.id },
      });

      await this.database.issue.update({
        where: { id: issueId },
        data: { upvotes: { decrement: 1 } },
      });

      return { voted: false, upvotes: issue.upvotes - 1 };
    }

    await this.database.issueVote.create({
      data: { issueId, userId },
    });

    await this.database.issue.update({
      where: { id: issueId },
      data: { upvotes: { increment: 1 } },
    });

    return { voted: true, upvotes: issue.upvotes + 1 };
  }

  async hasUserVoted(userId: string, issueId: string) {
    const vote = await this.database.issueVote.findUnique({
      where: {
        issueId_userId: { issueId, userId },
      },
    });
    return { voted: Boolean(vote) };
  }

  async addComment(
    userId: string,
    issueId: string,
    dto: CreateIssueCommentDto,
  ) {
    const issue = await this.database.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    const user = await this.database.user.findUnique({
      where: { id: userId },
    });

    return this.database.issueComment.create({
      data: {
        content: dto.content,
        isOfficial: user?.isAdmin || false,
        issueId,
        authorId: userId,
      },
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
            isAdmin: true,
          },
        },
      },
    });
  }

  async deleteIssue(userId: string, issueId: string) {
    const issue = await this.database.issue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundException("Issue not found");
    }

    const user = await this.database.user.findUnique({
      where: { id: userId },
    });

    if (!user?.isAdmin && issue.authorId !== userId) {
      throw new ForbiddenException("You can only delete your own issues");
    }

    await this.database.issue.delete({
      where: { id: issueId },
    });

    return { success: true };
  }

  async getIssueStats(campusId?: string, dormId?: string, floorId?: string) {
    const where: Prisma.IssueWhereInput = {};
    if (campusId) {
      where.campusId = campusId;
    }
    if (dormId) {
      where.dormId = dormId;
    }
    if (floorId) {
      where.floorId = floorId;
    }

    const [open, inProgress, resolved, total] = await Promise.all([
      this.database.issue.count({ where: { ...where, status: "OPEN" } }),
      this.database.issue.count({ where: { ...where, status: "IN_PROGRESS" } }),
      this.database.issue.count({ where: { ...where, status: "RESOLVED" } }),
      this.database.issue.count({ where }),
    ]);

    return {
      open,
      inProgress,
      resolved,
      total,
      resolutionRate: total > 0 ? ((resolved / total) * 100).toFixed(1) : 0,
    };
  }

  private getIssueInclude() {
    return {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      _count: {
        select: {
          comments: true,
          votes: true,
        },
      },
    };
  }
}
