import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";

import { CurrentUser, Public } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { LeaderboardService } from "./leaderboard.service";
import type {
  LeaderboardPeriod,
  LeaderboardScope,
} from "./leaderboard.service";

@Controller("leaderboard")
export class LeaderboardController {
  constructor(private leaderboardService: LeaderboardService) {}

  @Public()
  @Get()
  async getLeaderboard(
    @Query("scope") scope: string | undefined,
    @Query("scopeId") scopeId: string | undefined,
    @Query("period") period: string | undefined,
    @Query("limit") limit: string | undefined,
  ) {
    return this.leaderboardService.getLeaderboard(
      (scope as LeaderboardScope) || "global",
      scopeId,
      (period as LeaderboardPeriod) || "all",
      limit ? Number.parseInt(limit, 10) : 50,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get("my-rank")
  async getMyRank(
    @CurrentUser() user: { userId: string },
    @Query("scope") scope: string | undefined,
    @Query("scopeId") scopeId: string | undefined,
  ) {
    return this.leaderboardService.getUserRank(
      user.userId,
      scope as LeaderboardScope | undefined,
      scopeId,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get("my-stats")
  async getMyStats(@CurrentUser() user: { userId: string }) {
    return this.leaderboardService.getStats(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("my-history")
  async getMyPointHistory(
    @CurrentUser() user: { userId: string },
    @Query("limit") limit?: string,
  ) {
    return this.leaderboardService.getPointHistory(
      user.userId,
      limit ? Number.parseInt(limit, 10) : 20,
    );
  }

  @Public()
  @Get("user/:userId")
  async getUserStats(@Param("userId") userId: string) {
    return this.leaderboardService.getStats(userId);
  }
}
