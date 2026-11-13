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

  // ==================== PROVIDER ENDPOINTS ====================

  @Post("provider")
  @UseGuards(JwtAuthGuard)
  createProvider(
    @CurrentUserId() userId: string,
    @Body() dto: CreateProviderDto,
  ) {
    return this.servicesService.createProvider(userId, dto);
  }

  @Get("provider/me")
  @UseGuards(JwtAuthGuard)
  getMyProvider(@CurrentUserId() userId: string) {
    return this.servicesService.getMyProvider(userId);
  }

  @Get("provider/:id")
  getProvider(@Param("id") id: string) {
    return this.servicesService.getProvider(id);
  }

  @Patch("provider")
  @UseGuards(JwtAuthGuard)
  updateProvider(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateProviderDto,
  ) {
    return this.servicesService.updateProvider(userId, dto);
  }

  // ==================== SERVICE LISTING ENDPOINTS ====================

  @Post("listings")
  @UseGuards(JwtAuthGuard)
  createServiceListing(
    @CurrentUserId() userId: string,
    @Body() dto: CreateServiceListingDto,
  ) {
    return this.servicesService.createServiceListing(userId, dto);
  }

  @Get("listings")
  getServices(@Query() query: ServiceQueryDto) {
    return this.servicesService.getServices(query);
  }

  @Get("listings/:id")
  getServiceById(@Param("id") id: string) {
    return this.servicesService.getServiceById(id);
  }

  @Patch("listings/:id")
  @UseGuards(JwtAuthGuard)
  updateServiceListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateServiceListingDto,
  ) {
    return this.servicesService.updateServiceListing(userId, id, dto);
  }

  @Delete("listings/:id")
  @UseGuards(JwtAuthGuard)
  deleteServiceListing(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.servicesService.deleteServiceListing(userId, id);
  }

  // ==================== BOOKING ENDPOINTS ====================

  @Post("bookings")
  @UseGuards(JwtAuthGuard)
  createBooking(
    @CurrentUserId() userId: string,
    @Body() dto: CreateBookingDto,
  ) {
    return this.servicesService.createBooking(userId, dto);
  }

  @Get("bookings/my")
  @UseGuards(JwtAuthGuard)
  getMyBookings(@CurrentUserId() userId: string) {
    return this.servicesService.getMyBookings(userId);
  }

  @Patch("bookings/:id/status")
  @UseGuards(JwtAuthGuard)
  updateBookingStatus(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.servicesService.updateBookingStatus(userId, id, dto);
  }

  // ==================== REVIEW ENDPOINTS ====================

  @Post("reviews")
  @UseGuards(JwtAuthGuard)
  createReview(
    @CurrentUserId() userId: string,
    @Body() dto: CreateServiceReviewDto,
  ) {
    return this.servicesService.createReview(userId, dto);
  }

  @Get("provider/:id/reviews")
  getProviderReviews(@Param("id") id: string) {
    return this.servicesService.getProviderReviews(id);
  }
}
