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

import { JwtAuthGuard, OptionalJwtAuthGuard } from "../auth/auth.guard";
import { CurrentUserId } from "../auth/decorators";
import {
  CreateGroupDto,
  CreateGroupEventDto,
  CreateGroupMessageDto,
  GroupMessageQueryDto,
  GroupQueryDto,
  UpdateGroupDto,
  UpdateGroupEventDto,
  UpdateMemberRoleDto,
} from "./dto";
import { GroupsService } from "./groups.service";

@Controller("groups")
export class GroupsController {
  constructor(private groupsService: GroupsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createGroup(
    @CurrentUserId() userId: string,
    @Body() dto: CreateGroupDto,
  ) {
    return this.groupsService.createGroup(userId, dto);
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getGroups(
    @CurrentUserId() userId: string | null,
    @Query() query: GroupQueryDto,
  ) {
    return this.groupsService.getGroups(userId, query);
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  async getMyGroups(@CurrentUserId() userId: string) {
    return this.groupsService.getMyGroups(userId);
  }

  @Get(":groupId")
  async getGroup(@Param("groupId") groupId: string) {
    return this.groupsService.getGroupById(groupId);
  }

  @Patch(":groupId")
  @UseGuards(JwtAuthGuard)
  async updateGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: UpdateGroupDto,
  ) {
    return this.groupsService.updateGroup(userId, groupId, dto);
  }

  @Delete(":groupId")
  @UseGuards(JwtAuthGuard)
  async deleteGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.deleteGroup(userId, groupId);
  }

  @Post(":groupId/join")
  @UseGuards(JwtAuthGuard)
  async joinGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.joinGroup(userId, groupId);
  }

  @Post(":groupId/leave")
  @UseGuards(JwtAuthGuard)
  async leaveGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.leaveGroup(userId, groupId);
  }

  @Get(":groupId/membership")
  @UseGuards(JwtAuthGuard)
  async checkMembership(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.isMember(userId, groupId);
  }

  @Patch(":groupId/members/:memberId/role")
  @UseGuards(JwtAuthGuard)
  async updateMemberRole(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("memberId") memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.groupsService.updateMemberRole(userId, groupId, memberId, dto);
  }

  @Delete(":groupId/members/:memberId")
  @UseGuards(JwtAuthGuard)
  async removeMember(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("memberId") memberId: string,
  ) {
    return this.groupsService.removeMember(userId, groupId, memberId);
  }

  @Get(":groupId/members")
  @UseGuards(OptionalJwtAuthGuard)
  async getMembers(
    @CurrentUserId() userId: string | null,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.getMembers(userId, groupId);
  }

  @Post(":groupId/messages")
  @UseGuards(JwtAuthGuard)
  async postMessage(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: CreateGroupMessageDto,
  ) {
    return this.groupsService.postMessage(userId, groupId, dto);
  }

  @Get(":groupId/messages")
  @UseGuards(JwtAuthGuard)
  async getMessages(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Query() query: GroupMessageQueryDto,
  ) {
    return this.groupsService.getMessages(userId, groupId, query);
  }

  @Delete(":groupId/messages/:messageId")
  @UseGuards(JwtAuthGuard)
  async deleteMessage(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("messageId") messageId: string,
  ) {
    return this.groupsService.deleteMessage(userId, groupId, messageId);
  }

  @Post(":groupId/events")
  @UseGuards(JwtAuthGuard)
  async createEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: CreateGroupEventDto,
  ) {
    return this.groupsService.createEvent(userId, groupId, dto);
  }

  @Get(":groupId/events")
  @UseGuards(OptionalJwtAuthGuard)
  async getEvents(
    @CurrentUserId() userId: string | null,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.getEvents(userId, groupId);
  }

  @Get(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  async getEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.getEventById(userId, groupId, eventId);
  }

  @Patch(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  async updateEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
    @Body() dto: UpdateGroupEventDto,
  ) {
    return this.groupsService.updateEvent(userId, groupId, eventId, dto);
  }

  @Post(":groupId/events/:eventId/attend")
  @UseGuards(JwtAuthGuard)
  async attendEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.attendEvent(userId, groupId, eventId);
  }

  @Delete(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  async deleteEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.deleteEvent(userId, groupId, eventId);
  }
}
