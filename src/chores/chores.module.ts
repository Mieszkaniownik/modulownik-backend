import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { ChoresController } from "./chores.controller";
import { ChoresService } from "./chores.service";

@Module({
  imports: [DatabaseModule],
  controllers: [ChoresController],
  providers: [ChoresService],
  exports: [ChoresService],
})
export class ChoresModule {}
