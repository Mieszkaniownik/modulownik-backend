import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { FoodSharingController } from "./food-sharing.controller";
import { FoodSharingService } from "./food-sharing.service";

@Module({
  imports: [DatabaseModule],
  controllers: [FoodSharingController],
  providers: [FoodSharingService],
  exports: [FoodSharingService],
})
export class FoodSharingModule {}
