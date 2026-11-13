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
@UseGuards(AuthGuard)
export class ShoppingController {
  constructor(private readonly shoppingService: ShoppingService) {}

  // ==================== SHOPPING LISTS ====================

  @Post("lists")
  createShoppingList(
    @Body() dto: CreateShoppingListDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingList(dto, user.userId);
  }

  @Get("lists")
  getShoppingLists(@Query() query: ShoppingListQueryDto) {
    return this.shoppingService.getShoppingLists(query);
  }

  @Get("lists/:id")
  getShoppingListById(@Param("id") id: string) {
    return this.shoppingService.getShoppingListById(id);
  }

  @Patch("lists/:id")
  updateShoppingList(
    @Param("id") id: string,
    @Body() dto: UpdateShoppingListDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.updateShoppingList(id, dto, user.userId);
  }

  @Delete("lists/:id")
  deleteShoppingList(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.deleteShoppingList(id, user.userId);
  }

  // ==================== SHOPPING ITEMS ====================

  @Post("items")
  addShoppingItem(
    @Body() dto: CreateShoppingItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.addShoppingItem(dto, user.userId);
  }

  @Patch("items/:id")
  updateShoppingItem(
    @Param("id") id: string,
    @Body() dto: UpdateShoppingItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.updateShoppingItem(id, dto, user.userId);
  }

  @Delete("items/:id")
  deleteShoppingItem(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.deleteShoppingItem(id, user.userId);
  }

  @Patch("items/:id/toggle")
  toggleItemPurchased(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.toggleItemPurchased(id, user.userId);
  }

  // ==================== SHOPPING ROTATION ====================

  @Post("rotation")
  createShoppingRotation(
    @Body() dto: CreateShoppingRotationDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingRotation(dto, user.userId);
  }

  @Get("rotation/:moduleId")
  getShoppingRotation(@Param("moduleId") moduleId: string) {
    return this.shoppingService.getShoppingRotation(moduleId);
  }

  @Patch("rotation/:moduleId")
  updateShoppingRotation(
    @Param("moduleId") moduleId: string,
    @Body() dto: UpdateShoppingRotationDto,
  ) {
    return this.shoppingService.updateShoppingRotation(moduleId, dto);
  }

  @Post("rotation/:moduleId/advance")
  advanceShoppingRotation(@Param("moduleId") moduleId: string) {
    return this.shoppingService.advanceShoppingRotation(moduleId);
  }

  // ==================== SHOPPING PURCHASES ====================

  @Post("purchases")
  createShoppingPurchase(
    @Body() dto: CreateShoppingPurchaseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.shoppingService.createShoppingPurchase(dto, user.userId);
  }

  @Get("purchases/list/:shoppingListId")
  getShoppingPurchases(@Param("shoppingListId") shoppingListId: string) {
    return this.shoppingService.getShoppingPurchases(shoppingListId);
  }

  @Get("purchases/module/:moduleId")
  getModulePurchaseHistory(
    @Param("moduleId") moduleId: string,
    @Query("limit") limit?: string,
  ) {
    return this.shoppingService.getModulePurchaseHistory(
      moduleId,
      limit ? parseInt(limit) : 20,
    );
  }

  // ==================== STATS ====================

  @Get("stats/:moduleId")
  getShoppingStats(@Param("moduleId") moduleId: string) {
    return this.shoppingService.getShoppingStats(moduleId);
  }
}
