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
import { Throttle } from "@nestjs/throttler";

import { JwtAuthGuard, OptionalJwtAuthGuard } from "../auth/auth.guard";
import { CurrentUser, CurrentUserId, Public } from "../auth/decorators";
import {
  CreateCommentDto,
  CreatePostDto,
  CreateReactionDto,
  FeedQueryDto,
  UpdatePostDto,
} from "./dto";
import { PostsService } from "./posts.service";

@Controller("posts")
export class PostsController {
  constructor(private postsService: PostsService) {}

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  async createPost(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreatePostDto,
  ) {
    return this.postsService.createPost(user.userId, dto);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get("feed")
  async getFeed(
    @Query() query: FeedQueryDto,
    @CurrentUserId() userId: string | null,
  ) {
    return this.postsService.getFeed(query, userId ?? undefined);
  }

  @Public()
  @Get(":id")
  async getPostById(@Param("id") id: string) {
    return this.postsService.getPostById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id")
  async updatePost(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.updatePost(id, user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  async deletePost(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; isAdmin?: boolean },
  ) {
    return this.postsService.deletePost(id, user.userId, user.isAdmin || false);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post("comments")
  async createComment(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateCommentDto,
  ) {
    return this.postsService.createComment(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("comments/:id")
  async deleteComment(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; isAdmin?: boolean },
  ) {
    return this.postsService.deleteComment(
      id,
      user.userId,
      user.isAdmin || false,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post("reactions")
  async toggleReaction(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateReactionDto,
  ) {
    return this.postsService.toggleReaction(user.userId, dto);
  }
}
