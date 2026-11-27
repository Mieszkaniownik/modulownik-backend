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
import { AlertsService } from "./alerts.service";
import {
  AlertQueryDto,
  CreateAlertDto,
  NearbyAlertsQueryDto,
  UpdateAlertDto,
  VerifyAlertDto,
} from "./dto";

@Controller("alerts")
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createAlert(
    @CurrentUserId() userId: string,
    @Body() dto: CreateAlertDto,
  ) {
    return this.alertsService.createAlert(userId, dto);
  }

  @Get()
  async getAlerts(@Query() query: AlertQueryDto) {
    return this.alertsService.getAlerts(query);
  }

  @Get("stats")
  async getStats() {
    return this.alertsService.getAlertStats();
  }

  @Get("nearby")
  async getNearbyAlerts(@Query() query: NearbyAlertsQueryDto) {
    return this.alertsService.getNearbyAlerts(
      query.latitude,
      query.longitude,
      query.radiusKm,
    );
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  async getMyAlerts(@CurrentUserId() userId: string) {
    return this.alertsService.getMyAlerts(userId);
  }

  @Get(":id")
  async getAlert(@Param("id") id: string) {
    return this.alertsService.getAlertById(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  async updateAlert(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateAlertDto,
  ) {
    return this.alertsService.updateAlert(userId, id, dto);
  }

  @Post(":id/verify")
  @UseGuards(JwtAuthGuard)
  async verifyAlert(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: VerifyAlertDto,
  ) {
    return this.alertsService.verifyAlert(userId, id, dto);
  }

  @Get(":id/verification")
  @UseGuards(JwtAuthGuard)
  async getMyVerification(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.alertsService.getUserVerification(userId, id);
  }

  @Delete(":id/verification")
  @UseGuards(JwtAuthGuard)
  async removeVerification(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ) {
    return this.alertsService.removeVerification(userId, id);
  }

  @Post(":id/expire")
  @UseGuards(JwtAuthGuard)
  async expireAlert(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.expireAlert(userId, id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  async deleteAlert(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.deleteAlert(userId, id);
  }
}
