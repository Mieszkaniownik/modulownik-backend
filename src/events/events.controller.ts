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

import { CurrentUser, Public } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import {
  CreateEventDto,
  EventQueryDto,
  UpdateAttendeeStatusDto,
  UpdateEventDto,
} from "./dto";
import { EventsService } from "./events.service";

@Controller("events")
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async createEvent(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateEventDto,
  ) {
    return this.eventsService.createEvent(user.userId, dto);
  }

  @Public()
  @Get()
  async getEvents(@Query() query: EventQueryDto) {
    return this.eventsService.getEvents(query);
  }

  @Public()
  @Get(":id")
  async getEventById(@Param("id") id: string) {
    return this.eventsService.getEventById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get("my/events")
  async getMyEvents(@CurrentUser() user: { userId: string }) {
    return this.eventsService.getMyEvents(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id")
  async updateEvent(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdateEventDto,
  ) {
    return this.eventsService.updateEvent(id, user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  async deleteEvent(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; isAdmin?: boolean },
  ) {
    return this.eventsService.deleteEvent(
      id,
      user.userId,
      user.isAdmin || false,
    );
  }

  // ==================== ATTENDANCE ====================
  @UseGuards(JwtAuthGuard)
  @Post(":id/attend")
  async updateAttendeeStatus(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdateAttendeeStatusDto,
  ) {
    return this.eventsService.updateAttendeeStatus(id, user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":id/attend")
  async removeAttendee(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.eventsService.removeAttendee(id, user.userId);
  }
}
