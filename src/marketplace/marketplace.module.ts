import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { MarketplaceController } from "./marketplace.controller";
import { MarketplaceService } from "./marketplace.service";

@Module({
  controllers: [MarketplaceController],
  providers: [MarketplaceService],
  imports: [DatabaseModule],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
