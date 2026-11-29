import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUserId } from "../auth/decorators";
import { UserService } from "./user.service";

@ApiTags("account")
@Controller("account")
@UseGuards(AuthGuard)
@ApiBearerAuth("access-token")
export class AccountController {
  constructor(private readonly userService: UserService) {}

  @Get("export")
  @ApiOperation({ summary: "Export all of my personal data as JSON" })
  async export(@CurrentUserId() userId: string) {
    return this.userService.exportData(userId);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete my account and all associated data" })
  async deleteAccount(@CurrentUserId() userId: string): Promise<void> {
    await this.userService.deleteAccount(userId);
  }
}
