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
  CreateBookingDto,
  CreateProviderDto,
  CreateServiceListingDto,
  CreateServiceReviewDto,
  ServiceQueryDto,
  UpdateBookingStatusDto,
  UpdateProviderDto,
  UpdateServiceListingDto,
} from "./dto";
import { ServicesService } from "./services.service";

@Controller("services")
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post("provider")
  @UseGuards(JwtAuthGuard)
  async createProvider(
    @CurrentUserId() userId: string,
    @Body() dto: CreateProviderDto,
  ) {
    return this.servicesService.createProvider(userId, dto);
  }

  @Get("provider/me")
  @UseGuards(JwtAuthGuard)
  async getMyProvider(@CurrentUserId() userId: string) {
    return this.servicesService.getMyProvider(userId);
  }

  @Get("provider/:id")
  async getProvider(@Param("id") id: string) {
    return this.servicesService.getProvider(id);
  }

  @Patch("provider")
  @UseGuards(JwtAuthGuard)
  async updateProvider(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateProviderDto,
  ) {
    return this.servicesService.updateProvider(userId, dto);
  }

  @Post("listings")
  @UseGuards(JwtAuthGuard)
  async createServiceListing(
    @CurrentUserId() userId: string,
    @Body() dto: CreateServiceListingDto,
  ) {
    return this.servicesService.createServiceListing(userId, dto);
  }

  @Get("listings")
  async getServices(@Query() query: ServiceQueryDto) {
    return this.servicesService.getServices(query);
  }

  @Get("listings/:id")
  async getServiceById(@Param("id") id: string) {
    return this.servicesService.getServiceById(id);
  }

  @Patch("listings/:id")
  @UseGuards(JwtAuthGuard)
  async updateServiceListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateServiceListingDto,
  ) {
    return this.servicesService.updateServiceListing(userId, id, dto);
  }

  @Delete("listings/:id")
  @UseGuards(JwtAuthGuard)
  async deleteServiceListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.servicesService.deleteServiceListing(userId, id);
  }

  @Post("bookings")
  @UseGuards(JwtAuthGuard)
  async createBooking(
    @CurrentUserId() userId: string,
    @Body() dto: CreateBookingDto,
  ) {
    return this.servicesService.createBooking(userId, dto);
  }

  @Get("bookings/my")
  @UseGuards(JwtAuthGuard)
  async getMyBookings(@CurrentUserId() userId: string) {
    return this.servicesService.getMyBookings(userId);
  }

  @Patch("bookings/:id/status")
  @UseGuards(JwtAuthGuard)
  async updateBookingStatus(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.servicesService.updateBookingStatus(userId, id, dto);
  }

  @Post("reviews")
  @UseGuards(JwtAuthGuard)
  async createReview(
    @CurrentUserId() userId: string,
    @Body() dto: CreateServiceReviewDto,
  ) {
    return this.servicesService.createReview(userId, dto);
  }

  @Get("provider/:id/reviews")
  async getProviderReviews(@Param("id") id: string) {
    return this.servicesService.getProviderReviews(id);
  }
}
