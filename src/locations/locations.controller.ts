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

import { CurrentUser, Public } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import {
  AssignRoomDto,
  CreateCampusDto,
  CreateDormDto,
  CreateFloorDto,
  CreateModuleDto,
  CreateRoomDto,
} from "./dto";
import { LocationsService } from "./locations.service";

@Controller("locations")
export class LocationsController {
  constructor(private locationsService: LocationsService) {}

  // ==================== CAMPUS ====================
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

  @UseGuards(JwtAuthGuard)
  @Post("campuses")
  async createCampus(@Body() dto: CreateCampusDto) {
    return this.locationsService.createCampus(dto);
  }

  // ==================== DORM ====================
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

  @UseGuards(JwtAuthGuard)
  @Post("dorms")
  async createDorm(@Body() dto: CreateDormDto) {
    return this.locationsService.createDorm(dto);
  }

  // ==================== FLOOR ====================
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

  @UseGuards(JwtAuthGuard)
  @Post("floors")
  async createFloor(@Body() dto: CreateFloorDto) {
    return this.locationsService.createFloor(dto);
  }

  // ==================== MODULE ====================
  @Public()
  @Get("modules/:id")
  async getModuleById(@Param("id") id: string) {
    return this.locationsService.getModuleById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post("modules")
  async createModule(@Body() dto: CreateModuleDto) {
    return this.locationsService.createModule(dto);
  }

  // ==================== ROOM ====================
  @Public()
  @Get("rooms/:id")
  async getRoomById(@Param("id") id: string) {
    return this.locationsService.getRoomById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post("rooms")
  async createRoom(@Body() dto: CreateRoomDto) {
    return this.locationsService.createRoom(dto);
  }

  // ==================== USER ROOM ASSIGNMENT ====================
  @UseGuards(JwtAuthGuard)
  @Patch("my-room")
  async assignMyRoom(
    @CurrentUser() user: { userId: string },
    @Body() dto: AssignRoomDto,
  ) {
    return this.locationsService.assignUserToRoom(user.userId, dto.roomId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("my-room")
  async removeMyRoom(@CurrentUser() user: { userId: string }) {
    return this.locationsService.removeUserFromRoom(user.userId);
  }

  // ==================== HIERARCHY ====================
  @Public()
  @Get("hierarchy")
  async getFullHierarchy() {
    return this.locationsService.getFullHierarchy();
  }
}
