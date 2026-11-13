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
  CreateMarketItemDto,
  MarketQueryDto,
  UpdateMarketItemDto,
} from "./dto";
import { MarketplaceService } from "./marketplace.service";

@Controller("marketplace")
export class MarketplaceController {
  constructor(private marketplaceService: MarketplaceService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async createItem(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateMarketItemDto,
  ) {
    return this.marketplaceService.createItem(user.userId, dto);
  }

  @Public()
  @Get()
  async getItems(@Query() query: MarketQueryDto) {
    return this.marketplaceService.getItems(query);
  }

  @Public()
  @Get(":id")
  async getItemById(@Param("id") id: string) {
    return this.marketplaceService.getItemById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get("my/listings")
  async getMyListings(@CurrentUser() user: { userId: string }) {
    return this.marketplaceService.getMyListings(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id")
  async updateItem(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdateMarketItemDto,
  ) {
    return this.marketplaceService.updateItem(id, user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id/sold")
  async markAsSold(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.marketplaceService.markAsSold(id, user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  async deleteItem(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string; isAdmin?: boolean },
  ) {
    return this.marketplaceService.deleteItem(
      id,
      user.userId,
      user.isAdmin || false,
    );
  }
}
