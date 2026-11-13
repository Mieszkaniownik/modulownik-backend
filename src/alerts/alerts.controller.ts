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
  createAlert(@CurrentUserId() userId: string, @Body() dto: CreateAlertDto) {
    return this.alertsService.createAlert(userId, dto);
  }

  @Get()
  getAlerts(@Query() query: AlertQueryDto) {
    return this.alertsService.getAlerts(query);
  }

  @Get("stats")
  getStats() {
    return this.alertsService.getAlertStats();
  }

  @Get("nearby")
  getNearbyAlerts(@Query() query: NearbyAlertsQueryDto) {
    return this.alertsService.getNearbyAlerts(
      query.latitude,
      query.longitude,
      query.radiusKm,
    );
  }

  @Get("my")
  @UseGuards(JwtAuthGuard)
  getMyAlerts(@CurrentUserId() userId: string) {
    return this.alertsService.getMyAlerts(userId);
  }

  @Get(":id")
  getAlert(@Param("id") id: string) {
    return this.alertsService.getAlertById(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  updateAlert(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateAlertDto,
  ) {
    return this.alertsService.updateAlert(userId, id, dto);
  }

  @Post(":id/verify")
  @UseGuards(JwtAuthGuard)
  verifyAlert(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: VerifyAlertDto,
  ) {
    return this.alertsService.verifyAlert(userId, id, dto);
  }

  @Get(":id/verification")
  @UseGuards(JwtAuthGuard)
  getMyVerification(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.getUserVerification(userId, id);
  }

  @Delete(":id/verification")
  @UseGuards(JwtAuthGuard)
  removeVerification(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.removeVerification(userId, id);
  }

  @Post(":id/expire")
  @UseGuards(JwtAuthGuard)
  expireAlert(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.expireAlert(userId, id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  deleteAlert(@CurrentUserId() userId: string, @Param("id") id: string) {
    return this.alertsService.deleteAlert(userId, id);
  }
}
