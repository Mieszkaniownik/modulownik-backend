import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/decorators";
import { ChoresService } from "./chores.service";
import {
  AssignChoreDto,
  ChoreQueryDto,
  CreateChoreDto,
  CreateModuleMessageDto,
  CreateModuleMessageReplyDto,
  LogChoreDto,
  UpdateChoreDto,
} from "./dto";

@Controller("chores")
@UseGuards(AuthGuard)
export class ChoresController {
  constructor(private readonly choresService: ChoresService) {}

  // ==================== CHORES ====================

  @Post()
  createChore(
    @Body() dto: CreateChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.createChore(dto, user.userId);
  }

  @Get()
  getChores(@Query() query: ChoreQueryDto) {
    return this.choresService.getChores(query);
  }

  @Get(":id")
  getChoreById(@Param("id") id: string) {
    return this.choresService.getChoreById(id);
  }

  @Patch(":id")
  updateChore(
    @Param("id") id: string,
    @Body() dto: UpdateChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.updateChore(id, dto, user.userId);
  }

  @Delete(":id")
  deleteChore(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.deleteChore(id, user.userId);
  }

  // ==================== ASSIGNMENTS ====================

  @Post(":id/assign")
  assignChore(@Param("id") id: string, @Body() dto: AssignChoreDto) {
    return this.choresService.assignChore(id, dto);
  }

  @Delete(":id/assign/:userId")
  removeAssignment(@Param("id") id: string, @Param("userId") userId: string) {
    return this.choresService.removeAssignment(id, userId);
  }

  @Post(":id/rotate")
  rotateChore(@Param("id") id: string) {
    return this.choresService.rotateChore(id);
  }

  // ==================== CHORE LOGS ====================

  @Post(":id/log")
  logChore(
    @Param("id") id: string,
    @Body() dto: LogChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.logChore(id, user.userId, dto);
  }

  @Get(":id/logs")
  getChoreLogs(@Param("id") id: string, @Query("limit") limit?: string) {
    return this.choresService.getChoreLogs(id, limit ? parseInt(limit) : 50);
  }

  // ==================== STATS ====================

  @Get("stats/user/:userId")
  getUserChoreStats(
    @Param("userId") userId: string,
    @Query("moduleId") moduleId?: string,
  ) {
    return this.choresService.getUserChoreStats(userId, moduleId);
  }

  @Get("stats/module/:moduleId")
  getModuleChoreStats(@Param("moduleId") moduleId: string) {
    return this.choresService.getModuleChoreStats(moduleId);
  }

  // ==================== MODULE MESSAGES ====================

  @Post("messages")
  createModuleMessage(
    @Body() dto: CreateModuleMessageDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.createModuleMessage(dto, user.userId);
  }

  @Get("messages/module/:moduleId")
  getModuleMessages(@Param("moduleId") moduleId: string) {
    return this.choresService.getModuleMessages(moduleId);
  }

  @Post("messages/:id/reply")
  replyToModuleMessage(
    @Param("id") id: string,
    @Body() dto: CreateModuleMessageReplyDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.replyToModuleMessage(id, dto, user.userId);
  }

  @Patch("messages/:id/resolve")
  resolveModuleMessage(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.resolveModuleMessage(id, user.userId);
  }

  @Delete("messages/:id")
  deleteModuleMessage(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.deleteModuleMessage(id, user.userId);
  }
}
