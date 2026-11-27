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
