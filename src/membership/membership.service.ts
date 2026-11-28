import { ForbiddenException, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

@Injectable()
export class MembershipService {
  constructor(private readonly db: DatabaseService) {}

  async getUserModuleId(userId: string): Promise<string | null> {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: { room: true },
    });
    return user?.room?.moduleId ?? null;
  }

  async isAdmin(userId: string): Promise<boolean> {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true },
    });
    return user?.isAdmin ?? false;
  }

  async assertModuleMember(userId: string, moduleId: string): Promise<void> {
    if (await this.isAdmin(userId)) {
      return;
    }
    const userModuleId = await this.getUserModuleId(userId);
    if (!userModuleId || userModuleId !== moduleId) {
      throw new ForbiddenException("You do not have access to this module");
    }
  }

  async assertUserInModule(userId: string, moduleId: string): Promise<void> {
    if (await this.isAdmin(userId)) {
      return;
    }
    const userModuleId = await this.getUserModuleId(userId);
    if (!userModuleId || userModuleId !== moduleId) {
      throw new ForbiddenException("User is not a member of this module");
    }
  }

  async assertUserInLocation(
    userId: string,
    location: {
      campusId?: string;
      dormId?: string;
      floorId?: string;
      moduleId?: string;
    },
  ): Promise<void> {
    if (await this.isAdmin(userId)) {
      return;
    }

    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: {
        room: {
          include: {
            module: {
              include: { floor: { include: { dorm: true } } },
            },
          },
        },
      },
    });

    if (!user?.room) {
      throw new ForbiddenException(
        "You must be assigned to a room to perform this action",
      );
    }

    const { room } = user;
    if (location.moduleId && room.moduleId !== location.moduleId) {
      throw new ForbiddenException("You do not belong to this module");
    }
    if (location.floorId && room.module.floorId !== location.floorId) {
      throw new ForbiddenException("You do not belong to this floor");
    }
    if (location.dormId && room.module.floor.dormId !== location.dormId) {
      throw new ForbiddenException("You do not belong to this dorm");
    }
    if (
      location.campusId &&
      room.module.floor.dorm.campusId !== location.campusId
    ) {
      throw new ForbiddenException("You do not belong to this campus");
    }
  }

  async assertGroupMember(userId: string, groupId: string): Promise<void> {
    if (await this.isAdmin(userId)) {
      return;
    }
    const membership = await this.db.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException("You are not a member of this group");
    }
  }
}
