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
import { ModuleMembershipGuard } from "../membership/module-membership.guard";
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
@UseGuards(AuthGuard, ModuleMembershipGuard)
export class ChoresController {
  constructor(private readonly choresService: ChoresService) {}

  @Post()
  async createChore(
    @Body() dto: CreateChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.createChore(dto, user.userId);
  }

  @Get()
  async getChores(
    @Query() query: ChoreQueryDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.getChores(query, user.userId);
  }

  @Get(":id")
  async getChoreById(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.getChoreByIdForUser(id, user.userId);
  }

  @Patch(":id")
  async updateChore(
    @Param("id") id: string,
    @Body() dto: UpdateChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.updateChore(id, dto, user.userId);
  }

  @Delete(":id")
  async deleteChore(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.deleteChore(id, user.userId);
  }

  @Post(":id/assign")
  async assignChore(
    @Param("id") id: string,
    @Body() dto: AssignChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.assignChore(id, dto, user.userId);
  }

  @Delete(":id/assign/:userId")
  async removeAssignment(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.removeAssignment(id, userId, user.userId);
  }

  @Post(":id/rotate")
  async rotateChore(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.rotateChore(id, user.userId);
  }

  @Post(":id/log")
  async logChore(
    @Param("id") id: string,
    @Body() dto: LogChoreDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.logChore(id, user.userId, dto);
  }

  @Get(":id/logs")
  async getChoreLogs(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Query("limit") limit?: string,
  ) {
    return this.choresService.getChoreLogs(
      id,
      user.userId,
      limit ? Number.parseInt(limit) : 50,
    );
  }

  @Get("stats/user/:userId")
  async getUserChoreStats(
    @Param("userId") userId: string,
    @CurrentUser() user: { userId: string },
    @Query("moduleId") moduleId?: string,
  ) {
    return this.choresService.getUserChoreStats(userId, user.userId, moduleId);
  }

  @Get("stats/module/:moduleId")
  async getModuleChoreStats(
    @Param("moduleId") moduleId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.getModuleChoreStats(moduleId, user.userId);
  }

  @Post("messages")
  async createModuleMessage(
    @Body() dto: CreateModuleMessageDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.createModuleMessage(dto, user.userId);
  }

  @Get("messages/module/:moduleId")
  async getModuleMessages(
    @Param("moduleId") moduleId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.getModuleMessages(moduleId, user.userId);
  }

  @Post("messages/:id/reply")
  async replyToModuleMessage(
    @Param("id") id: string,
    @Body() dto: CreateModuleMessageReplyDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.replyToModuleMessage(id, dto, user.userId);
  }

  @Patch("messages/:id/resolve")
  async resolveModuleMessage(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.resolveModuleMessage(id, user.userId);
  }

  @Delete("messages/:id")
  async deleteModuleMessage(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.choresService.deleteModuleMessage(id, user.userId);
  }
}
