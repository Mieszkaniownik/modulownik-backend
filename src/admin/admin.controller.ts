import { ReportStatus } from "@prisma/client";

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { RequireAdmin } from "../auth/roles/role.decorator";
import { AdminGuard } from "../auth/roles/role.guard";
import { AdminService } from "./admin.service";
import { BanUserDto, UpdateReportDto } from "./dto";

@ApiTags("admin")
@Controller("admin")
@UseGuards(AuthGuard, AdminGuard)
@RequireAdmin()
@ApiBearerAuth("access-token")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("stats")
  getStats() {
    return this.adminService.getStats();
  }

  @Get("users")
  listUsers(
    @Query("search") search?: string,
    @Query("take") take?: string,
    @Query("skip") skip?: string,
  ) {
    return this.adminService.listUsers(
      search,
      take ? Number.parseInt(take, 10) : 50,
      skip ? Number.parseInt(skip, 10) : 0,
    );
  }

  @Patch("users/:id/ban")
  setBan(@Param("id") id: string, @Body() dto: BanUserDto) {
    return this.adminService.setBan(id, dto.banned);
  }

  @Get("reports")
  listReports(@Query("status") status?: ReportStatus) {
    return this.adminService.listReports(status);
  }

  @Patch("reports/:id")
  updateReport(@Param("id") id: string, @Body() dto: UpdateReportDto) {
    return this.adminService.updateReport(id, dto.status);
  }

  @Delete("posts/:id")
  deletePost(@Param("id") id: string) {
    return this.adminService.deletePost(id);
  }

  @Delete("comments/:id")
  deleteComment(@Param("id") id: string) {
    return this.adminService.deleteComment(id);
  }

  @Delete("messages/:id")
  deleteMessage(@Param("id") id: string) {
    return this.adminService.deleteMessage(id);
  }

  @Delete("market-items/:id")
  deleteMarketItem(@Param("id") id: string) {
    return this.adminService.deleteMarketItem(id);
  }
}
