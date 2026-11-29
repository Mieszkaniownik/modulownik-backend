import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser, CurrentUserId } from "../auth/decorators";
import { RequireAdmin } from "../auth/roles/role.decorator";
import { AdminGuard } from "../auth/roles/role.guard";
import { UpdateUserDto } from "./dto/update-user.dto";
import {
  PublicUserDto,
  UserResponseDto,
  userToPublicDto,
} from "./dto/user-response.dto";
import { UserService } from "./user.service";

@ApiTags("users")
@Controller("users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: "Get all users" })
  @ApiResponse({
    status: 200,
    description: "List of users retrieved successfully",
  })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async findAll(
    @CurrentUser() user: { userId: string; isAdmin: boolean },
  ): Promise<(UserResponseDto | PublicUserDto)[]> {
    return this.userService.findAll(user.isAdmin);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get user by ID" })
  @ApiParam({ name: "id", description: "User ID" })
  @ApiResponse({
    status: 200,
    description: "User retrieved successfully",
  })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @ApiResponse({
    status: 404,
    description: "User not found",
  })
  async findOne(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; isAdmin: boolean },
  ): Promise<UserResponseDto | PublicUserDto> {
    if (user.isAdmin || user.userId === id) {
      return this.userService.findByIdMetadata(id);
    }
    return userToPublicDto(await this.userService.findByIdOrThrow(id));
  }

  @Patch(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update user" })
  @ApiResponse({
    status: 200,
    description: "User updated successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad request",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden action",
  })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async update(
    @Param("id") id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUserId() currentUserId: string,
  ): Promise<UserResponseDto> {
    return this.userService.update(id, updateUserDto, currentUserId);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete user (Admin only)" })
  @ApiResponse({
    status: 204,
    description: "User deleted successfully",
  })
  @ApiResponse({
    status: 404,
    description: "User not found",
  })
  @UseGuards(AuthGuard, AdminGuard)
  @RequireAdmin()
  @ApiBearerAuth("access-token")
  async remove(@Param("id") id: string): Promise<void> {
    return this.userService.remove(id);
  }
}
