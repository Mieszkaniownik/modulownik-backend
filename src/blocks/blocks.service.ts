import { BadRequestException, Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  nickname: true,
  avatarUrl: true,
};

@Injectable()
export class BlocksService {
  constructor(private readonly db: DatabaseService) {}

  async block(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException("You cannot block yourself");
    }
    return this.db.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    });
  }

  async unblock(blockerId: string, blockedId: string) {
    await this.db.block.deleteMany({ where: { blockerId, blockedId } });
    return { blocked: false };
  }

  async listBlocked(blockerId: string) {
    const blocks = await this.db.block.findMany({
      where: { blockerId },
      include: { blocked: { select: userSelect } },
      orderBy: { createdAt: "desc" },
    });
    return blocks.map((block) => block.blocked);
  }

  async hasBlockBetween(a: string, b: string): Promise<boolean> {
    const block = await this.db.block.findFirst({
      where: {
        OR: [
          { blockerId: a, blockedId: b },
          { blockerId: b, blockedId: a },
        ],
      },
      select: { id: true },
    });
    return block !== null;
  }

  async getHiddenAuthorIds(userId: string): Promise<string[]> {
    const [blocking, blockedBy] = await Promise.all([
      this.db.block.findMany({
        where: { blockerId: userId },
        select: { blockedId: true },
      }),
      this.db.block.findMany({
        where: { blockedId: userId },
        select: { blockerId: true },
      }),
    ]);
    return [
      ...new Set([
        ...blocking.map((b) => b.blockedId),
        ...blockedBy.map((b) => b.blockerId),
      ]),
    ];
  }
}
