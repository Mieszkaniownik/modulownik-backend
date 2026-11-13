import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { LeaderboardController } from "./leaderboard.controller";
import { LeaderboardService } from "./leaderboard.service";

@Module({
  controllers: [LeaderboardController],
  providers: [LeaderboardService],
  imports: [DatabaseModule],
  exports: [LeaderboardService],
})
export class LeaderboardModule {}
