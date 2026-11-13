import { Injectable } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

export type LeaderboardScope =
  | "global"
  | "campus"
  | "dorm"
  | "floor"
  | "module";
export type LeaderboardPeriod = "all" | "month" | "week";

@Injectable()
export class LeaderboardService {
  constructor(private readonly database: DatabaseService) {}

  async getLeaderboard(
    scope: LeaderboardScope = "global",
    scopeId?: string,
    period: LeaderboardPeriod = "all",
    limit = 50,
  ) {
    const dateFilter = this.getDateFilter(period);

    // Build the where clause based on scope
    const userWhere: Record<string, unknown> = {};

    if (scope !== "global" && scopeId) {
      switch (scope) {
        case "campus": {
          userWhere.room = {
            module: {
              floor: {
                dorm: { campusId: scopeId },
              },
            },
          };
          break;
        }
        case "dorm": {
          userWhere.room = {
            module: {
              floor: { dormId: scopeId },
            },
          };
          break;
        }
        case "floor": {
          userWhere.room = {
            module: { floorId: scopeId },
          };
          break;
        }
        case "module": {
          userWhere.room = { moduleId: scopeId };
          break;
        }
      }
    }

    if (period === "all") {
      // Use total points from user
      const users = await this.database.user.findMany({
        where: userWhere,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
          points: true,
          room: {
            select: {
              number: true,
              module: {
                select: {
                  name: true,
                  floor: {
                    select: {
                      number: true,
                      dorm: {
                        select: {
                          name: true,
                          campus: { select: { name: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { points: "desc" },
        take: limit,
      });

      return users.map((user, index) => ({
        rank: index + 1,
        ...user,
      }));
    }

    // For time-bounded periods, aggregate from point logs
    const pointLogs = await this.database.pointLog.groupBy({
      by: ["userId"],
      _sum: { points: true },
      where: {
        createdAt: dateFilter,
        user: userWhere,
      },
      orderBy: { _sum: { points: "desc" } },
      take: limit,
    });

    const userIds = pointLogs.map((log) => log.userId);
    const users = await this.database.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        nickname: true,
        avatarUrl: true,
        room: {
          select: {
            number: true,
            module: {
              select: {
                name: true,
                floor: {
                  select: {
                    number: true,
                    dorm: {
                      select: {
                        name: true,
                        campus: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    return pointLogs.map((log, index) => ({
      rank: index + 1,
      points: log._sum.points || 0,
      ...userMap.get(log.userId),
    }));
  }

  async getUserRank(
    userId: string,
    scope: LeaderboardScope = "global",
    scopeId?: string,
  ) {
    const user = await this.database.user.findUnique({
      where: { id: userId },
      select: { points: true },
    });

    if (!user) {
      return null;
    }

    const userWhere: Record<string, unknown> = {
      points: { gt: user.points },
    };

    if (scope !== "global" && scopeId) {
      switch (scope) {
        case "campus": {
          userWhere.room = {
            module: {
              floor: {
                dorm: { campusId: scopeId },
              },
            },
          };
          break;
        }
        case "dorm": {
          userWhere.room = {
            module: {
              floor: { dormId: scopeId },
            },
          };
          break;
        }
        case "floor": {
          userWhere.room = {
            module: { floorId: scopeId },
          };
          break;
        }
        case "module": {
          userWhere.room = { moduleId: scopeId };
          break;
        }
      }
    }

    const usersAbove = await this.database.user.count({ where: userWhere });

    return {
      rank: usersAbove + 1,
      points: user.points,
    };
  }

  async getPointHistory(userId: string, limit = 20) {
    return this.database.pointLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async getStats(userId: string) {
    const user = await this.database.user.findUnique({
      where: { id: userId },
      select: {
        points: true,
        _count: {
          select: {
            posts: true,
            comments: true,
            events: true,
            marketItems: true,
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    const globalRank = await this.getUserRank(userId);

    return {
      totalPoints: user.points,
      globalRank: globalRank?.rank,
      stats: {
        postsCreated: user._count.posts,
        commentsAdded: user._count.comments,
        eventsCreated: user._count.events,
        itemsListed: user._count.marketItems,
      },
    };
  }

  private getDateFilter(period: LeaderboardPeriod): { gte: Date } | undefined {
    if (period === "all") {
      return undefined;
    }

    const now = new Date();
    if (period === "week") {
      now.setDate(now.getDate() - 7);
    } else if (period === "month") {
      now.setMonth(now.getMonth() - 1);
    }

    return { gte: now };
  }
}
