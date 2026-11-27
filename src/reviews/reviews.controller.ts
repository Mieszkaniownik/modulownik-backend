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
  CreateLocationReviewDto,
  CreateLocationWishDto,
  ReviewQueryDto,
  UpdateLocationReviewDto,
  UpdateLocationWishDto,
  WishQueryDto,
} from "./dto";
import { ReviewsService } from "./reviews.service";

@Controller("reviews")
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createReview(
    @CurrentUserId() userId: string,
    @Body() dto: CreateLocationReviewDto,
  ) {
    return this.reviewsService.createReview(userId, dto);
  }

  @Get()
  async getReviews(@Query() query: ReviewQueryDto) {
    return this.reviewsService.getReviews(query);
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  async getMyReviews(@CurrentUserId() userId: string) {
    return this.reviewsService.getMyReviews(userId);
  }

  @Get("stats")
  async getLocationStats(
    @Query("targetType") targetType: string,
    @Query("targetId") targetId: string,
  ) {
    return this.reviewsService.getLocationStats(targetType, targetId);
  }

  @Get(":id")
  async getReview(@Param("id") id: string) {
    return this.reviewsService.getReviewById(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  async updateReview(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateLocationReviewDto,
  ) {
    return this.reviewsService.updateReview(userId, id, dto);
  }

  @Post(":id/helpful")
  @UseGuards(JwtAuthGuard)
  async markHelpful(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.reviewsService.markReviewHelpful(userId, id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  async deleteReview(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.reviewsService.deleteReview(userId, id);
  }

  @Post("wishes")
  @UseGuards(JwtAuthGuard)
  async createWish(
    @CurrentUserId() userId: string,
    @Body() dto: CreateLocationWishDto,
  ) {
    return this.reviewsService.createWish(userId, dto);
  }

  @Get("wishes")
  async getWishes(@Query() query: WishQueryDto) {
    return this.reviewsService.getWishes(query);
  }

  @Get("wishes/my")
  @UseGuards(JwtAuthGuard)
  async getMyWishes(@CurrentUserId() userId: string) {
    return this.reviewsService.getMyWishes(userId);
  }

  @Get("wishes/:id")
  async getWish(@Param("id") id: string) {
    return this.reviewsService.getWishById(id);
  }

  @Patch("wishes/:id")
  @UseGuards(JwtAuthGuard)
  async updateWish(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateLocationWishDto,
  ) {
    return this.reviewsService.updateWish(userId, id, dto);
  }

  @Post("wishes/:id/vote")
  @UseGuards(JwtAuthGuard)
  async voteWish(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.reviewsService.voteWish(userId, id);
  }

  @Get("wishes/:id/voted")
  @UseGuards(JwtAuthGuard)
  async hasVotedWish(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.reviewsService.hasUserVotedWish(userId, id);
  }

  @Delete("wishes/:id")
  @UseGuards(JwtAuthGuard)
  async deleteWish(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.reviewsService.deleteWish(userId, id);
  }
}
