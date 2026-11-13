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

  // ============ GROUPS ============

  @Post()
  @UseGuards(JwtAuthGuard)
  createGroup(@CurrentUserId() userId: string, @Body() dto: CreateGroupDto) {
    return this.groupsService.createGroup(userId, dto);
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  getGroups(
    @CurrentUserId() userId: string | null,
    @Query() query: GroupQueryDto,
  ) {
    return this.groupsService.getGroups(userId, query);
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  getMyGroups(@CurrentUserId() userId: string) {
    return this.groupsService.getMyGroups(userId);
  }

  @Get(":groupId")
  getGroup(@Param("groupId") groupId: string) {
    return this.groupsService.getGroupById(groupId);
  }

  @Patch(":groupId")
  @UseGuards(JwtAuthGuard)
  updateGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: UpdateGroupDto,
  ) {
    return this.groupsService.updateGroup(userId, groupId, dto);
  }

  @Delete(":groupId")
  @UseGuards(JwtAuthGuard)
  deleteGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.deleteGroup(userId, groupId);
  }

  // ============ MEMBERSHIP ============

  @Post(":groupId/join")
  @UseGuards(JwtAuthGuard)
  joinGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.joinGroup(userId, groupId);
  }

  @Post(":groupId/leave")
  @UseGuards(JwtAuthGuard)
  leaveGroup(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.leaveGroup(userId, groupId);
  }

  @Get(":groupId/membership")
  @UseGuards(JwtAuthGuard)
  checkMembership(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.isMember(userId, groupId);
  }

  @Patch(":groupId/members/:memberId/role")
  @UseGuards(JwtAuthGuard)
  updateMemberRole(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("memberId") memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.groupsService.updateMemberRole(userId, groupId, memberId, dto);
  }

  @Delete(":groupId/members/:memberId")
  @UseGuards(JwtAuthGuard)
  removeMember(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("memberId") memberId: string,
  ) {
    return this.groupsService.removeMember(userId, groupId, memberId);
  }

  @Get(":groupId/members")
  @UseGuards(OptionalJwtAuthGuard)
  getMembers(
    @CurrentUserId() userId: string | null,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.getMembers(userId, groupId);
  }

  // ============ GROUP MESSAGES ============

  @Post(":groupId/messages")
  @UseGuards(JwtAuthGuard)
  postMessage(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: CreateGroupMessageDto,
  ) {
    return this.groupsService.postMessage(userId, groupId, dto);
  }

  @Get(":groupId/messages")
  @UseGuards(JwtAuthGuard)
  getMessages(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Query() query: GroupMessageQueryDto,
  ) {
    return this.groupsService.getMessages(userId, groupId, query);
  }

  @Delete(":groupId/messages/:messageId")
  @UseGuards(JwtAuthGuard)
  deleteMessage(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("messageId") messageId: string,
  ) {
    return this.groupsService.deleteMessage(userId, groupId, messageId);
  }

  // ============ GROUP EVENTS ============

  @Post(":groupId/events")
  @UseGuards(JwtAuthGuard)
  createEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Body() dto: CreateGroupEventDto,
  ) {
    return this.groupsService.createEvent(userId, groupId, dto);
  }

  @Get(":groupId/events")
  @UseGuards(OptionalJwtAuthGuard)
  getEvents(
    @CurrentUserId() userId: string | null,
    @Param("groupId") groupId: string,
  ) {
    return this.groupsService.getEvents(userId, groupId);
  }

  @Get(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  getEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.getEventById(userId, groupId, eventId);
  }

  @Patch(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  updateEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
    @Body() dto: UpdateGroupEventDto,
  ) {
    return this.groupsService.updateEvent(userId, groupId, eventId, dto);
  }

  @Post(":groupId/events/:eventId/attend")
  @UseGuards(JwtAuthGuard)
  attendEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.attendEvent(userId, groupId, eventId);
  }

  @Delete(":groupId/events/:eventId")
  @UseGuards(JwtAuthGuard)
  deleteEvent(
    @CurrentUserId() userId: string,
    @Param("groupId") groupId: string,
    @Param("eventId") eventId: string,
  ) {
    return this.groupsService.deleteEvent(userId, groupId, eventId);
  }
}
