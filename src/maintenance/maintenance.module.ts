import { Module } from "@nestjs/common";

import { UploadModule } from "../upload/upload.module";
import { MaintenanceService } from "./maintenance.service";

@Module({
  imports: [UploadModule],
  providers: [MaintenanceService],
})
export class MaintenanceModule {}
