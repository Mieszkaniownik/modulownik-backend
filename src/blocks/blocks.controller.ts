import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUserId } from "../auth/decorators";
import { BlocksService } from "./blocks.service";

@ApiTags("blocks")
@Controller("blocks")
@UseGuards(AuthGuard)
@ApiBearerAuth("access-token")
export class BlocksController {
  constructor(private readonly blocksService: BlocksService) {}

  @Get()
  list(@CurrentUserId() userId: string) {
    return this.blocksService.listBlocked(userId);
  }

  @Post(":userId")
  block(@CurrentUserId() userId: string, @Param("userId") targetId: string) {
    return this.blocksService.block(userId, targetId);
  }

  @Delete(":userId")
  unblock(@CurrentUserId() userId: string, @Param("userId") targetId: string) {
    return this.blocksService.unblock(userId, targetId);
  }
}
