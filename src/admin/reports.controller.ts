import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUserId } from "../auth/decorators";
import { AdminService } from "./admin.service";
import { CreateReportDto } from "./dto";

@ApiTags("reports")
@Controller("reports")
@UseGuards(AuthGuard)
@ApiBearerAuth("access-token")
export class ReportsController {
  constructor(private readonly adminService: AdminService) {}

  @Post()
  createReport(@CurrentUserId() userId: string, @Body() dto: CreateReportDto) {
    return this.adminService.createReport(userId, dto);
  }

  @Get("mine")
  getMyReports(@CurrentUserId() userId: string) {
    return this.adminService.listMyReports(userId);
  }
}
