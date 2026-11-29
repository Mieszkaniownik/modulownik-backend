import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";

import { CurrentUser, Public } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { RequireAdmin } from "../auth/roles/role.decorator";
import { AdminGuard } from "../auth/roles/role.guard";
import {
  AssignRoomDto,
  CreateCampusDto,
  CreateDormDto,
  CreateFloorDto,
  CreateModuleDto,
  CreateRoomDto,
  JoinRoomDto,
} from "./dto";
import { LocationsService } from "./locations.service";

@Controller("locations")
export class LocationsController {
  constructor(private locationsService: LocationsService) {}

  @Public()
  @Get("campuses")
  async getAllCampuses() {
    return this.locationsService.getAllCampuses();
  }

  @Public()
  @Get("campuses/:id")
  async getCampusById(@Param("id") id: string) {
    return this.locationsService.getCampusById(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("campuses")
  async createCampus(@Body() dto: CreateCampusDto) {
    return this.locationsService.createCampus(dto);
  }

  @Public()
  @Get("dorms")
  async getAllDorms() {
    return this.locationsService.getAllDorms();
  }

  @Public()
  @Get("dorms/:id")
  async getDormById(@Param("id") id: string) {
    return this.locationsService.getDormById(id);
  }

  @Public()
  @Get("campuses/:campusId/dorms")
  async getDormsByCampus(@Param("campusId") campusId: string) {
    return this.locationsService.getAllDorms(campusId);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("dorms")
  async createDorm(@Body() dto: CreateDormDto) {
    return this.locationsService.createDorm(dto);
  }

  @Public()
  @Get("dorms/:dormId/floors")
  async getFloorsByDorm(@Param("dormId") dormId: string) {
    return this.locationsService.getFloorsByDorm(dormId);
  }

  @Public()
  @Get("floors/:id")
  async getFloorById(@Param("id") id: string) {
    return this.locationsService.getFloorById(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("floors")
  async createFloor(@Body() dto: CreateFloorDto) {
    return this.locationsService.createFloor(dto);
  }

  @Public()
  @Get("floors/:floorId/modules")
  async getModulesByFloor(@Param("floorId") floorId: string) {
    return this.locationsService.getModulesByFloor(floorId);
  }

  @Public()
  @Get("modules/:id")
  async getModuleById(@Param("id") id: string) {
    return this.locationsService.getModuleById(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("modules")
  async createModule(@Body() dto: CreateModuleDto) {
    return this.locationsService.createModule(dto);
  }

  @Public()
  @Get("modules/:moduleId/rooms")
  async getRoomsByModule(@Param("moduleId") moduleId: string) {
    return this.locationsService.getRoomsByModule(moduleId);
  }

  @Public()
  @Get("rooms/:id")
  async getRoomById(@Param("id") id: string) {
    return this.locationsService.getRoomById(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("rooms")
  async createRoom(@Body() dto: CreateRoomDto) {
    return this.locationsService.createRoom(dto);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Patch("users/:userId/room")
  async assignUserRoom(
    @Param("userId") userId: string,
    @Body() dto: AssignRoomDto,
  ) {
    return this.locationsService.assignUserToRoom(userId, dto.roomId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Patch("my-room")
  async joinMyRoom(
    @CurrentUser() user: { userId: string },
    @Body() dto: JoinRoomDto,
  ) {
    return this.locationsService.joinRoomByInviteCode(
      user.userId,
      dto.inviteCode,
    );
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Get("rooms/:id/invite-code")
  async getRoomInviteCode(@Param("id") id: string) {
    return this.locationsService.getRoomInviteCode(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @RequireAdmin()
  @Post("rooms/:id/invite-code/regenerate")
  async regenerateRoomInviteCode(@Param("id") id: string) {
    return this.locationsService.regenerateRoomInviteCode(id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("my-room")
  async removeMyRoom(@CurrentUser() user: { userId: string }) {
    return this.locationsService.removeUserFromRoom(user.userId);
  }

  @Public()
  @Get("hierarchy")
  async getFullHierarchy() {
    return this.locationsService.getFullHierarchy();
  }
}
