import { ChoreStatus } from "@prisma/client";

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  AssignChoreDto,
  ChoreQueryDto,
  CreateChoreDto,
  CreateModuleMessageDto,
  CreateModuleMessageReplyDto,
  LogChoreDto,
  MAX_CHORE_POINTS,
  UpdateChoreDto,
} from "./dto";

@Injectable()
export class ChoresService {
  constructor(
    private db: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createChore(dto: CreateChoreDto, userId: string) {
    await this.membership.assertModuleMember(userId, dto.moduleId);

    if (dto.assignedUserIds && dto.assignedUserIds.length > 0) {
      for (const uid of dto.assignedUserIds) {
        await this.membership.assertUserInModule(uid, dto.moduleId);
      }
    }

    const points = Math.min(Math.max(dto.points ?? 10, 0), MAX_CHORE_POINTS);

    const chore = await this.db.chore.create({
      data: {
        name: dto.name,
        description: dto.description,
        frequency: dto.frequency,
        customDays: dto.customDays,
        points,
        moduleId: dto.moduleId,
        createdById: userId,
      },
      include: {
        module: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        assignments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
        },
      },
    });

    if (dto.assignedUserIds && dto.assignedUserIds.length > 0) {
      const now = new Date();
      await this.db.choreAssignment.createMany({
        data: dto.assignedUserIds.map((uid, index) => ({
          choreId: chore.id,
          userId: uid,
          startDate: now,
          order: index,
          isCurrently: index === 0,
        })),
      });
    }

    return this.getChoreById(chore.id);
  }

  async getChores(query: ChoreQueryDto, userId: string) {
    let moduleId = query.moduleId;
    if (moduleId) {
      await this.membership.assertModuleMember(userId, moduleId);
    } else if (!(await this.membership.isAdmin(userId))) {
      const own = await this.membership.getUserModuleId(userId);
      if (!own) {
        return [];
      }
      moduleId = own;
    }
    return this.db.chore.findMany({
      where: {
        moduleId,
        isActive: query.isActive,
      },
      include: {
        module: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        assignments: {
          where: { isCurrently: true },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
        },
        _count: {
          select: { logs: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getChoreByIdForUser(id: string, userId: string) {
    const chore = await this.getChoreById(id);
    await this.membership.assertModuleMember(userId, chore.moduleId);
    return chore;
  }

  async getChoreById(id: string) {
    const chore = await this.db.chore.findUnique({
      where: { id },
      include: {
        module: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        assignments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
          orderBy: { order: "asc" },
        },
        logs: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
          orderBy: { scheduledAt: "desc" },
          take: 20,
        },
      },
    });

    if (!chore) {
      throw new NotFoundException("Chore not found");
    }

    return chore;
  }

  async updateChore(id: string, dto: UpdateChoreDto, userId: string) {
    const chore = await this.getChoreById(id);

    if (chore.createdById !== userId) {
      throw new ForbiddenException("Only the creator can update this chore");
    }

    const data: Partial<UpdateChoreDto> = { ...dto };
    if (dto.points !== undefined) {
      data.points = Math.min(Math.max(dto.points, 0), MAX_CHORE_POINTS);
    }

    return this.db.chore.update({
      where: { id },
      data,
      include: {
        module: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        assignments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
        },
      },
    });
  }

  async deleteChore(id: string, userId: string) {
    const chore = await this.getChoreById(id);

    if (chore.createdById !== userId) {
      throw new ForbiddenException("Only the creator can delete this chore");
    }

    await this.db.chore.delete({ where: { id } });
    return { message: "Chore deleted successfully" };
  }

  async assignChore(choreId: string, dto: AssignChoreDto, actorId: string) {
    const chore = await this.db.chore.findUnique({ where: { id: choreId } });
    if (!chore) {
      throw new NotFoundException("Chore not found");
    }

    await this.membership.assertModuleMember(actorId, chore.moduleId);
    await this.membership.assertUserInModule(dto.userId, chore.moduleId);

    const maxOrder = await this.db.choreAssignment.aggregate({
      where: { choreId },
      _max: { order: true },
    });

    return this.db.choreAssignment.create({
      data: {
        choreId,
        userId: dto.userId,
        startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        order: dto.order ?? (maxOrder._max.order ?? -1) + 1,
        isCurrently: false,
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        chore: true,
      },
    });
  }

  async removeAssignment(choreId: string, userId: string, actorId: string) {
    const chore = await this.db.chore.findUnique({ where: { id: choreId } });
    if (!chore) {
      throw new NotFoundException("Chore not found");
    }

    await this.membership.assertModuleMember(actorId, chore.moduleId);

    await this.db.choreAssignment.deleteMany({
      where: { choreId, userId },
    });
    return { message: "Assignment removed" };
  }

  async rotateChore(choreId: string, actorId?: string) {
    if (actorId) {
      const chore = await this.db.chore.findUnique({ where: { id: choreId } });
      if (!chore) {
        throw new NotFoundException("Chore not found");
      }
      await this.membership.assertModuleMember(actorId, chore.moduleId);
    }

    return this.performRotation(choreId);
  }

  private async performRotation(choreId: string) {
    const assignments = await this.db.choreAssignment.findMany({
      where: { choreId },
      orderBy: { order: "asc" },
    });

    if (assignments.length === 0) {
      return;
    }

    const currentIndex = assignments.findIndex((a) => a.isCurrently);
    const nextIndex = (currentIndex + 1) % assignments.length;

    await this.db.$transaction(
      assignments.map((a, index) =>
        this.db.choreAssignment.update({
          where: { id: a.id },
          data: { isCurrently: index === nextIndex },
        }),
      ),
    );

    return this.getChoreById(choreId);
  }

  async logChore(choreId: string, userId: string, dto: LogChoreDto) {
    const chore = await this.getChoreById(choreId);

    const assignment = await this.db.choreAssignment.findFirst({
      where: { choreId, userId },
    });

    if (!assignment) {
      throw new ForbiddenException("You are not assigned to this chore");
    }

    const log = await this.db.choreLog.create({
      data: {
        choreId,
        userId,
        status: dto.status,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : new Date(),
        completedAt:
          dto.status === ChoreStatus.COMPLETED ? new Date() : undefined,
        notes: dto.notes,
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        chore: true,
      },
    });

    if (dto.status === ChoreStatus.COMPLETED) {
      await this.db.user.update({
        where: { id: userId },
        data: { points: { increment: chore.points } },
      });

      await this.db.pointLog.create({
        data: {
          points: chore.points,
          action: "EVENT_ATTENDED", // Using existing action type
          userId,
        },
      });

      await this.performRotation(choreId);
    }

    return log;
  }

  async getChoreLogs(choreId: string, userId: string, limit = 50) {
    const chore = await this.db.chore.findUnique({ where: { id: choreId } });
    if (!chore) {
      throw new NotFoundException("Chore not found");
    }
    await this.membership.assertModuleMember(userId, chore.moduleId);
    return this.db.choreLog.findMany({
      where: { choreId },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
      },
      orderBy: { scheduledAt: "desc" },
      take: Math.min(Math.max(limit || 50, 1), 200),
    });
  }

  async getUserChoreStats(
    userId: string,
    actorId: string,
    moduleId?: string,
  ) {
    if (userId !== actorId && !(await this.membership.isAdmin(actorId))) {
      const target = await this.membership.getUserModuleId(userId);
      if (!target) {
        throw new ForbiddenException("You do not have access to this user");
      }
      await this.membership.assertModuleMember(actorId, target);
    }
    return this.computeUserChoreStats(userId, moduleId);
  }

  private async computeUserChoreStats(userId: string, moduleId?: string) {
    const where = moduleId ? { userId, chore: { moduleId } } : { userId };

    const [completed, total] = await Promise.all([
      this.db.choreLog.count({
        where: { ...where, status: ChoreStatus.COMPLETED },
      }),
      this.db.choreLog.count({ where }),
    ]);

    const pointsEarned = await this.db.choreLog.aggregate({
      where: { ...where, status: ChoreStatus.COMPLETED },
      _count: true,
    });

    return {
      userId,
      completed,
      total,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      tasksCount: pointsEarned._count,
    };
  }

  async getModuleChoreStats(moduleId: string, actorId: string) {
    await this.membership.assertModuleMember(actorId, moduleId);
    const users = await this.db.user.findMany({
      where: { room: { module: { id: moduleId } } },
      select: { id: true, firstName: true, lastName: true, nickname: true },
    });

    const stats = await Promise.all(
      users.map(async (user) => {
        const userStats = await this.computeUserChoreStats(user.id, moduleId);
        return { ...user, ...userStats };
      }),
    );

    return stats;
  }

  async createModuleMessage(dto: CreateModuleMessageDto, userId: string) {
    await this.membership.assertModuleMember(userId, dto.moduleId);
    return this.db.moduleMessage.create({
      data: {
        content: dto.content,
        isAnonymous: dto.isAnonymous ?? true,
        authorId: userId,
        moduleId: dto.moduleId,
      },
      include: {
        author: dto.isAnonymous
          ? false
          : {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
        module: true,
        replies: {
          include: {
            author: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
        },
        _count: { select: { replies: true } },
      },
    });
  }

  async getModuleMessages(moduleId: string, actorId: string) {
    await this.membership.assertModuleMember(actorId, moduleId);
    const messages = await this.db.moduleMessage.findMany({
      where: { moduleId },
      include: {
        author: {
          select: { id: true, firstName: true, lastName: true, nickname: true },
        },
        module: true,
        replies: {
          include: {
            author: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        _count: { select: { replies: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return messages.map((m) => ({
      ...m,
      author: m.isAnonymous ? null : m.author,
      replies: m.replies.map((r) => ({
        ...r,
        author: r.isAnonymous ? null : r.author,
      })),
    }));
  }

  async replyToModuleMessage(
    messageId: string,
    dto: CreateModuleMessageReplyDto,
    userId: string,
  ) {
    const message = await this.db.moduleMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException("Message not found");
    }
    await this.membership.assertModuleMember(userId, message.moduleId);

    return this.db.moduleMessageReply.create({
      data: {
        content: dto.content,
        isAnonymous: dto.isAnonymous ?? true,
        authorId: userId,
        moduleMessageId: messageId,
      },
      include: {
        author: dto.isAnonymous
          ? false
          : {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
              },
            },
      },
    });
  }

  async resolveModuleMessage(messageId: string, userId: string) {
    const message = await this.db.moduleMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException("Message not found");
    }
    await this.membership.assertModuleMember(userId, message.moduleId);

    return this.db.moduleMessage.update({
      where: { id: messageId },
      data: { isResolved: true },
    });
  }

  async deleteModuleMessage(messageId: string, userId: string) {
    const message = await this.db.moduleMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException("Message not found");
    }

    if (message.authorId !== userId) {
      throw new ForbiddenException("Only the author can delete this message");
    }

    await this.db.moduleMessage.delete({ where: { id: messageId } });
    return { message: "Message deleted" };
  }
}
