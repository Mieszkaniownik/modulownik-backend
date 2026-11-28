import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  AttendeeStatus,
  CreateEventDto,
  EventQueryDto,
  EventScope,
  UpdateAttendeeStatusDto,
  UpdateEventDto,
} from "./dto";

@Injectable()
export class EventsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createEvent(creatorId: string, dto: CreateEventDto) {
    this.validateScope(dto);
    await this.membership.assertUserInLocation(creatorId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
      floorId: dto.floorId,
      moduleId: dto.moduleId,
    });

    const event = await this.database.event.create({
      data: {
        title: dto.title,
        description: dto.description,
        startTime: new Date(dto.startTime),
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        location: dto.location,
        imageUrl: dto.imageUrl,
        maxAttendees: dto.maxAttendees,
        isPublic: dto.isPublic ?? true,
        scope: dto.scope as "CAMPUS" | "DORM" | "FLOOR" | "MODULE",
        creatorId,
        campusId: dto.campusId,
        dormId: dto.dormId,
        floorId: dto.floorId,
        moduleId: dto.moduleId,
      },
      include: this.getEventInclude(),
    });

    await this.awardPoints(creatorId, "EVENT_CREATED", 15);

    return event;
  }

  async getEvents(query: EventQueryDto) {
    const limit = query.limit || 20;
    const where: Record<string, unknown> = {};

    if (query.scope) {
      where.scope = query.scope;
    }

    if (query.moduleId) {
      where.moduleId = query.moduleId;
    } else if (query.floorId) {
      where.floorId = query.floorId;
    } else if (query.dormId) {
      where.dormId = query.dormId;
    } else if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.upcoming) {
      where.startTime = { gte: new Date() };
    } else if (query.startDate || query.endDate) {
      where.startTime = {};
      if (query.startDate) {
        (where.startTime as Record<string, Date>).gte = new Date(
          query.startDate,
        );
      }
      if (query.endDate) {
        (where.startTime as Record<string, Date>).lte = new Date(query.endDate);
      }
    }

    return this.database.event.findMany({
      where,
      take: limit,
      orderBy: { startTime: "asc" },
      include: this.getEventInclude(),
    });
  }

  async getEventById(id: string) {
    const event = await this.database.event.findUnique({
      where: { id },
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

    if (!event) {
      throw new NotFoundException("Event not found");
    }

    return event;
  }

  async updateEvent(id: string, userId: string, dto: UpdateEventDto) {
    const event = await this.database.event.findUnique({
      where: { id },
      select: { creatorId: true },
    });

    if (!event) {
      throw new NotFoundException("Event not found");
    }

    if (event.creatorId !== userId) {
      throw new ForbiddenException("You can only edit your own events");
    }

    const updateData: Record<string, unknown> = { ...dto };
    if (dto.startTime) {
      updateData.startTime = new Date(dto.startTime);
    }
    if (dto.endTime) {
      updateData.endTime = new Date(dto.endTime);
    }

    return this.database.event.update({
      where: { id },
      data: updateData,
      include: this.getEventInclude(),
    });
  }

  async deleteEvent(id: string, userId: string, isAdmin: boolean) {
    const event = await this.database.event.findUnique({
      where: { id },
      select: { creatorId: true },
    });

    if (!event) {
      throw new NotFoundException("Event not found");
    }

    if (event.creatorId !== userId && !isAdmin) {
      throw new ForbiddenException("You can only delete your own events");
    }

    await this.database.event.delete({ where: { id } });
    return { success: true };
  }

  async updateAttendeeStatus(
    eventId: string,
    userId: string,
    dto: UpdateAttendeeStatusDto,
  ) {
    const event = await this.database.event.findUnique({
      where: { id: eventId },
      include: { _count: { select: { attendees: true } } },
    });

    if (!event) {
      throw new NotFoundException("Event not found");
    }

    if (
      dto.status === AttendeeStatus.GOING &&
      event.maxAttendees &&
      event._count.attendees >= event.maxAttendees
    ) {
      throw new ConflictException("Event is at full capacity");
    }

    const existingAttendee = await this.database.eventAttendee.findUnique({
      where: { userId_eventId: { userId, eventId } },
    });

    if (existingAttendee) {
      return this.database.eventAttendee.update({
        where: { id: existingAttendee.id },
        data: { status: dto.status },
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

    const attendee = await this.database.eventAttendee.create({
      data: {
        userId,
        eventId,
        status: dto.status,
      },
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

    if (dto.status === AttendeeStatus.GOING) {
      await this.awardPoints(userId, "EVENT_ATTENDED", 5);
    }

    return attendee;
  }

  async removeAttendee(eventId: string, userId: string) {
    const attendee = await this.database.eventAttendee.findUnique({
      where: { userId_eventId: { userId, eventId } },
    });

    if (!attendee) {
      throw new NotFoundException("Not registered for this event");
    }

    await this.database.eventAttendee.delete({ where: { id: attendee.id } });
    return { success: true };
  }

  async getMyEvents(userId: string) {
    return this.database.event.findMany({
      where: {
        OR: [
          { creatorId: userId },
          { attendees: { some: { userId, status: "GOING" } } },
        ],
      },
      orderBy: { startTime: "asc" },
      include: this.getEventInclude(),
    });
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
      campus: { select: { id: true, name: true } },
      dorm: { select: { id: true, name: true } },
      floor: { select: { id: true, number: true } },
      module: { select: { id: true, name: true } },
      _count: { select: { attendees: true } },
    };
  }

  private validateScope(dto: CreateEventDto) {
    switch (dto.scope) {
      case EventScope.CAMPUS: {
        if (!dto.campusId) {
          throw new ForbiddenException("campusId required");
        }
        break;
      }
      case EventScope.DORM: {
        if (!dto.dormId) {
          throw new ForbiddenException("dormId required");
        }
        break;
      }
      case EventScope.FLOOR: {
        if (!dto.floorId) {
          throw new ForbiddenException("floorId required");
        }
        break;
      }
      case EventScope.MODULE: {
        if (!dto.moduleId) {
          throw new ForbiddenException("moduleId required");
        }
        break;
      }
    }
  }

  private async awardPoints(userId: string, action: string, points: number) {
    await this.database.$transaction([
      this.database.pointLog.create({
        data: {
          userId,
          action: action as "EVENT_CREATED" | "EVENT_ATTENDED",
          points,
        },
      }),
      this.database.user.update({
        where: { id: userId },
        data: { points: { increment: points } },
      }),
    ]);
  }
}
