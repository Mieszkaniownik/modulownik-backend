import {
  AttendeeStatus,
  PostScope,
  Prisma,
  GroupCategory as PrismaGroupCategory,
  GroupRole as PrismaGroupRole,
} from "@prisma/client";

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateGroupDto,
  CreateGroupEventDto,
  CreateGroupMessageDto,
  GroupMessageQueryDto,
  GroupQueryDto,
  UpdateGroupDto,
  UpdateGroupEventDto,
  UpdateMemberRoleDto,
} from "./dto";

@Injectable()
export class GroupsService {
  constructor(
    private database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createGroup(userId: string, dto: CreateGroupDto) {
    await this.membership.assertUserInLocation(userId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
    });

    return this.database.communityGroup.create({
      data: {
        name: dto.name,
        description: dto.description,
        category: dto.category as PrismaGroupCategory,
        imageUrl: dto.imageUrl,
        isPrivate: dto.isPrivate || false,
        scope: PostScope.CAMPUS,
        campusId: dto.campusId,
        dormId: dto.dormId,
        creatorId: userId,
        members: {
          create: { userId, role: PrismaGroupRole.ADMIN },
        },
      },
      include: this.getGroupInclude(),
    });
  }

  async getGroups(userId: string | null, query: GroupQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.CommunityGroupWhereInput = {};

    if (userId && query.joinedOnly) {
      where.members = { some: { userId } };
    } else if (!userId) {
      where.isPrivate = false;
    }
    if (query.category) {
      where.category = query.category as PrismaGroupCategory;
    }
    if (query.campusId) {
      where.campusId = query.campusId;
    }
    if (query.dormId) {
      where.dormId = query.dormId;
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }
    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const groups = await this.database.communityGroup.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: this.getGroupInclude(),
    });

    return {
      groups,
      nextCursor:
        groups.length === limit ? groups.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getGroupById(groupId: string) {
    const group = await this.database.communityGroup.findUnique({
      where: { id: groupId },
      include: {
        ...this.getGroupInclude(),
        members: {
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
          orderBy: { role: "asc" },
        },
      },
    });
    if (!group) {
      throw new NotFoundException("Group not found");
    }
    return group;
  }

  async getMyGroups(userId: string) {
    const memberships = await this.database.groupMember.findMany({
      where: { userId },
      include: { group: { include: this.getGroupInclude() } },
      orderBy: { joinedAt: "desc" },
    });
    return memberships.map((m) => ({ ...m.group, myRole: m.role }));
  }

  async updateGroup(userId: string, groupId: string, dto: UpdateGroupDto) {
    await this.checkGroupAdmin(userId, groupId);
    const data: Prisma.CommunityGroupUncheckedUpdateInput = {
      ...dto,
      category: dto.category as PrismaGroupCategory,
    };
    if (dto.category) {
      data.category = dto.category as PrismaGroupCategory;
    }
    return this.database.communityGroup.update({
      where: { id: groupId },
      data,
      include: this.getGroupInclude(),
    });
  }

  async deleteGroup(userId: string, groupId: string) {
    await this.checkGroupAdmin(userId, groupId);
    await this.database.communityGroup.delete({ where: { id: groupId } });
    return { success: true };
  }

  async joinGroup(userId: string, groupId: string) {
    const group = await this.database.communityGroup.findUnique({
      where: { id: groupId },
    });
    if (!group) {
      throw new NotFoundException("Group not found");
    }
    const existing = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (existing) {
      throw new BadRequestException("You are already a member of this group");
    }
    await this.database.groupMember.create({
      data: { groupId, userId, role: PrismaGroupRole.MEMBER },
    });
    return { success: true };
  }

  async leaveGroup(userId: string, groupId: string) {
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership) {
      throw new BadRequestException("You are not a member of this group");
    }
    if (membership.role === PrismaGroupRole.ADMIN) {
      const adminCount = await this.database.groupMember.count({
        where: { groupId, role: PrismaGroupRole.ADMIN },
      });
      if (adminCount === 1) {
        throw new BadRequestException("Cannot leave group as the only admin");
      }
    }
    await this.database.groupMember.delete({ where: { id: membership.id } });
    return { success: true };
  }

  async updateMemberRole(
    userId: string,
    groupId: string,
    memberId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.checkGroupAdmin(userId, groupId);
    const member = await this.database.groupMember.findFirst({
      where: { groupId, userId: memberId },
    });
    if (!member) {
      throw new NotFoundException("Member not found");
    }
    return this.database.groupMember.update({
      where: { id: member.id },
      data: { role: dto.role as PrismaGroupRole },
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
    });
  }

  async removeMember(userId: string, groupId: string, memberId: string) {
    await this.checkGroupAdmin(userId, groupId);
    const member = await this.database.groupMember.findFirst({
      where: { groupId, userId: memberId },
    });
    if (!member) {
      throw new NotFoundException("Member not found");
    }
    if (member.role === PrismaGroupRole.ADMIN) {
      throw new ForbiddenException("Cannot remove an admin");
    }
    await this.database.groupMember.delete({ where: { id: member.id } });
    return { success: true };
  }

  async getMembers(userId: string | null, groupId: string) {
    const group = await this.database.communityGroup.findUnique({
      where: { id: groupId },
    });
    if (!group) {
      throw new NotFoundException("Group not found");
    }

    if (group.isPrivate && userId) {
      const membership = await this.database.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });
      if (!membership) {
        throw new ForbiddenException(
          "You must be a member to view members of this private group",
        );
      }
    } else if (group.isPrivate && !userId) {
      throw new ForbiddenException(
        "You must be logged in to view members of this private group",
      );
    }

    return this.database.groupMember.findMany({
      where: { groupId },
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
      orderBy: { role: "asc" },
    });
  }

  async isMember(userId: string, groupId: string) {
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    return { isMember: Boolean(membership), role: membership?.role };
  }

  async postMessage(
    userId: string,
    groupId: string,
    dto: CreateGroupMessageDto,
  ) {
    await this.checkGroupMember(userId, groupId);
    return this.database.groupMessage.create({
      data: {
        content: dto.content,
        imageUrl: dto.imageUrls?.[0] ?? null,
        groupId,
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
          },
        },
      },
    });
  }

  async getMessages(
    userId: string,
    groupId: string,
    query: GroupMessageQueryDto,
  ) {
    await this.checkGroupMember(userId, groupId);
    const limit = Number(query.limit) || 50;
    const where: Prisma.GroupMessageWhereInput = { groupId };
    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const messages = await this.database.groupMessage.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        author: {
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
        messages.length === limit
          ? messages.at(0)?.createdAt.toISOString()
          : null,
    };
  }

  async deleteMessage(userId: string, groupId: string, messageId: string) {
    const message = await this.database.groupMessage.findUnique({
      where: { id: messageId },
    });
    if (message?.groupId !== groupId) {
      throw new NotFoundException("Message not found");
    }
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (
      message.authorId !== userId &&
      !["ADMIN", "MODERATOR"].includes(membership?.role || "")
    ) {
      throw new ForbiddenException("Cannot delete this message");
    }
    await this.database.groupMessage.delete({ where: { id: messageId } });
    return { success: true };
  }

  async createEvent(userId: string, groupId: string, dto: CreateGroupEventDto) {
    await this.checkGroupMember(userId, groupId);
    return this.database.groupEvent.create({
      data: {
        title: dto.title,
        description: dto.description,
        startTime: new Date(dto.startTime),
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        location: dto.location,
        maxAttendees: dto.maxAttendees,
        groupId,
        creatorId: userId,
      },
      include: this.getEventInclude(),
    });
  }

  async getEvents(userId: string | null, groupId: string) {
    const group = await this.database.communityGroup.findUnique({
      where: { id: groupId },
    });
    if (!group) {
      throw new NotFoundException("Group not found");
    }

    if (group.isPrivate && userId) {
      const membership = await this.database.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });
      if (!membership) {
        throw new ForbiddenException(
          "You must be a member to view events of this private group",
        );
      }
    } else if (group.isPrivate && !userId) {
      throw new ForbiddenException(
        "You must be logged in to view events of this private group",
      );
    }

    return this.database.groupEvent.findMany({
      where: { groupId, startTime: { gte: new Date() } },
      orderBy: { startTime: "asc" },
      include: this.getEventInclude(),
    });
  }

  async getEventById(userId: string, groupId: string, eventId: string) {
    await this.checkGroupMember(userId, groupId);
    const event = await this.database.groupEvent.findUnique({
      where: { id: eventId },
      include: {
        ...this.getEventInclude(),
        attendees: {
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
    if (!event || event.groupId !== groupId) {
      throw new NotFoundException("Event not found");
    }
    return event;
  }

  async updateEvent(
    userId: string,
    groupId: string,
    eventId: string,
    dto: UpdateGroupEventDto,
  ) {
    const event = await this.database.groupEvent.findUnique({
      where: { id: eventId },
    });
    if (event?.groupId !== groupId) {
      throw new NotFoundException("Event not found");
    }
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (
      event.creatorId !== userId &&
      membership?.role !== PrismaGroupRole.ADMIN
    ) {
      throw new ForbiddenException("Cannot update this event");
    }
    const data: Prisma.GroupEventUncheckedUpdateInput = { ...dto };
    if (dto.startTime) {
      data.startTime = new Date(dto.startTime);
    }
    if (dto.endTime) {
      data.endTime = new Date(dto.endTime);
    }
    return this.database.groupEvent.update({
      where: { id: eventId },
      data,
      include: this.getEventInclude(),
    });
  }

  async attendEvent(userId: string, groupId: string, eventId: string) {
    await this.checkGroupMember(userId, groupId);
    const event = await this.database.groupEvent.findUnique({
      where: { id: eventId },
    });
    if (event?.groupId !== groupId) {
      throw new NotFoundException("Event not found");
    }
    const existing = await this.database.groupEventAttendee.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (existing) {
      await this.database.groupEventAttendee.delete({
        where: { id: existing.id },
      });
      return { attending: false };
    }
    const attendeeCount = await this.database.groupEventAttendee.count({
      where: { eventId },
    });
    if (event.maxAttendees && attendeeCount >= event.maxAttendees) {
      throw new BadRequestException("Event is at maximum capacity");
    }
    await this.database.groupEventAttendee.create({
      data: { eventId, userId, status: AttendeeStatus.GOING },
    });
    return { attending: true };
  }

  async deleteEvent(userId: string, groupId: string, eventId: string) {
    const event = await this.database.groupEvent.findUnique({
      where: { id: eventId },
    });
    if (event?.groupId !== groupId) {
      throw new NotFoundException("Event not found");
    }
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (
      event.creatorId !== userId &&
      membership?.role !== PrismaGroupRole.ADMIN
    ) {
      throw new ForbiddenException("Cannot delete this event");
    }
    await this.database.groupEvent.delete({ where: { id: eventId } });
    return { success: true };
  }

  private async checkGroupMember(userId: string, groupId: string) {
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException("You must be a member of this group");
    }
    return membership;
  }

  private async checkGroupAdmin(userId: string, groupId: string) {
    const membership = await this.database.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership || !["ADMIN", "MODERATOR"].includes(membership.role)) {
      throw new ForbiddenException("Admin or moderator privileges required");
    }
    return membership;
  }

  private getGroupInclude() {
    return {
      creator: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      _count: { select: { members: true, messages: true, events: true } },
    };
  }

  private getEventInclude() {
    return {
      creator: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      _count: { select: { attendees: true } },
    };
  }
}
