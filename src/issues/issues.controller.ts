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

import { JwtAuthGuard } from "../auth/auth.guard";
import { CurrentUserId } from "../auth/decorators";
import {
  CreateIssueCommentDto,
  CreateIssueDto,
  IssueQueryDto,
  UpdateIssueDto,
  UpdateIssueStatusDto,
} from "./dto";
import { IssuesService } from "./issues.service";

@Controller("issues")
export class IssuesController {
  constructor(private issuesService: IssuesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  createIssue(@CurrentUserId() userId: string, @Body() dto: CreateIssueDto) {
    return this.issuesService.createIssue(userId, dto);
  }

  @Get()
  getIssues(@Query() query: IssueQueryDto) {
    return this.issuesService.getIssues(query);
  }

  @Get("stats")
  getStats(
    @Query("campusId") campusId?: string,
    @Query("dormId") dormId?: string,
    @Query("floorId") floorId?: string,
  ) {
    return this.issuesService.getIssueStats(campusId, dormId, floorId);
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  getMyIssues(@CurrentUserId() userId: string) {
    return this.issuesService.getMyIssues(userId);
  }

  @Get(":id")
  getIssue(@Param("id") id: string) {
    return this.issuesService.getIssueById(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  updateIssue(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateIssueDto,
  ) {
    return this.issuesService.updateIssue(userId, id, dto);
  }

  @Patch(":id/status")
  @UseGuards(JwtAuthGuard)
  updateStatus(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateIssueStatusDto,
  ) {
    return this.issuesService.updateIssueStatus(userId, id, dto);
  }

  @Post(":id/upvote")
  @UseGuards(JwtAuthGuard)
  upvoteIssue(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.issuesService.upvoteIssue(userId, id);
  }

  @Get(":id/voted")
  @UseGuards(JwtAuthGuard)
  hasVoted(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.issuesService.hasUserVoted(userId, id);
  }

  @Post(":id/comments")
  @UseGuards(JwtAuthGuard)
  addComment(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: CreateIssueCommentDto,
  ) {
    return this.issuesService.addComment(userId, id, dto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  deleteIssue(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.issuesService.deleteIssue(userId, id);
  }
}
