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
  CreateFoodListingDto,
  FoodQueryDto,
  UpdateFoodListingDto,
} from "./dto";
import { FoodSharingService } from "./food-sharing.service";

@Controller("food-sharing")
export class FoodSharingController {
  constructor(private readonly foodSharingService: FoodSharingService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createListing(
    @CurrentUserId() userId: string,
    @Body() dto: CreateFoodListingDto,
  ) {
    return this.foodSharingService.createListing(userId, dto);
  }

  @Get()
  async getListings(@Query() query: FoodQueryDto) {
    return this.foodSharingService.getListings(query);
  }

  @Get("stats")
  async getStats(
    @Query("campusId") campusId?: string,
    @Query("dormId") dormId?: string,
  ) {
    return this.foodSharingService.getStats(campusId, dormId);
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  async getMyListings(@CurrentUserId() userId: string) {
    return this.foodSharingService.getMyListings(userId);
  }

  @Get(":id")
  async getListingById(@Param("id") id: string) {
    return this.foodSharingService.getListingById(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  async updateListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateFoodListingDto,
  ) {
    return this.foodSharingService.updateListing(userId, id, dto);
  }

  @Post(":id/reserve")
  @UseGuards(JwtAuthGuard)
  async reserveListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.foodSharingService.reserveListing(userId, id);
  }

  @Post(":id/cancel-reservation")
  @UseGuards(JwtAuthGuard)
  async cancelReservation(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.foodSharingService.cancelReservation(userId, id);
  }

  @Post(":id/taken")
  @UseGuards(JwtAuthGuard)
  async markAsTaken(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.foodSharingService.markAsTaken(userId, id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  async deleteListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.foodSharingService.deleteListing(userId, id);
  }
}
