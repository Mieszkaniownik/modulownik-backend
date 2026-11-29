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

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/decorators";
import { ModuleMembershipGuard } from "../membership/module-membership.guard";
import {
  CreateShoppingItemDto,
  CreateShoppingListDto,
  CreateShoppingPurchaseDto,
  CreateShoppingRotationDto,
  ShoppingListQueryDto,
  UpdateShoppingItemDto,
  UpdateShoppingListDto,
  UpdateShoppingRotationDto,
} from "./dto";
import { ShoppingService } from "./shopping.service";

@Controller("shopping")
@UseGuards(AuthGuard, ModuleMembershipGuard)
export class ShoppingController {
  constructor(private readonly shoppingService: ShoppingService) {}

  @Post("lists")
  createShoppingList(
    @Body() dto: CreateShoppingListDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingList(dto, user.userId);
  }

  @Get("lists")
  getShoppingLists(
    @Query() query: ShoppingListQueryDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.getShoppingLists(query, user.userId);
  }

  @Get("lists/:id")
  async getShoppingListById(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.getShoppingListById(id, user.userId);
  }

  @Patch("lists/:id")
  async updateShoppingList(
    @Param("id") id: string,
    @Body() dto: UpdateShoppingListDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.updateShoppingList(id, dto, user.userId);
  }

  @Delete("lists/:id")
  async deleteShoppingList(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.deleteShoppingList(id, user.userId);
  }

  @Post("items")
  addShoppingItem(
    @Body() dto: CreateShoppingItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.addShoppingItem(dto, user.userId);
  }

  @Patch("items/:id")
  async updateShoppingItem(
    @Param("id") id: string,
    @Body() dto: UpdateShoppingItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.updateShoppingItem(id, dto, user.userId);
  }

  @Delete("items/:id")
  async deleteShoppingItem(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.deleteShoppingItem(id, user.userId);
  }

  @Patch("items/:id/toggle")
  async toggleItemPurchased(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.toggleItemPurchased(id, user.userId);
  }

  @Post("rotation")
  async createShoppingRotation(
    @Body() dto: CreateShoppingRotationDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingRotation(dto, user.userId);
  }

  @Get("rotation/:moduleId")
  async getShoppingRotation(@Param("moduleId") moduleId: string) {
    return this.shoppingService.getShoppingRotation(moduleId);
  }

  @Patch("rotation/:moduleId")
  async updateShoppingRotation(
    @Param("moduleId") moduleId: string,
    @Body() dto: UpdateShoppingRotationDto,
  ) {
    return this.shoppingService.updateShoppingRotation(moduleId, dto);
  }

  @Post("rotation/:moduleId/advance")
  async advanceShoppingRotation(@Param("moduleId") moduleId: string) {
    return this.shoppingService.advanceShoppingRotation(moduleId);
  }

  @Post("purchases")
  async createShoppingPurchase(
    @Body() dto: CreateShoppingPurchaseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingPurchase(dto, user.userId);
  }

  @Get("purchases/list/:shoppingListId")
  getShoppingPurchases(
    @Param("shoppingListId") shoppingListId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.getShoppingPurchases(
      shoppingListId,
      user.userId,
    );
  }

  @Get("purchases/module/:moduleId")
  async getModulePurchaseHistory(
    @Param("moduleId") moduleId: string,
    @Query("limit") limit?: string,
  ) {
    return this.shoppingService.getModulePurchaseHistory(
      moduleId,
      limit ? Number.parseInt(limit) : 20,
    );
  }

  @Get("stats/:moduleId")
  async getShoppingStats(@Param("moduleId") moduleId: string) {
    return this.shoppingService.getShoppingStats(moduleId);
  }
}
