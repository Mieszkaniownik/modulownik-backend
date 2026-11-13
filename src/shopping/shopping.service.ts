import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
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

const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  nickname: true,
  avatarUrl: true,
};

@Injectable()
export class ShoppingService {
  constructor(private readonly db: DatabaseService) {}

  // ==================== SHOPPING LISTS ====================

  async createShoppingList(dto: CreateShoppingListDto, userId: string) {
    return this.db.shoppingList.create({
      data: {
        moduleId: dto.moduleId,
        name: dto.name,
      },
      include: {
        module: true,
        items: true,
      },
    });
  }

  async getShoppingLists(query: ShoppingListQueryDto) {
    const where: any = {};

    if (query.moduleId) {
      where.moduleId = query.moduleId;
    }

    return this.db.shoppingList.findMany({
      where,
      include: {
        module: true,
        items: {
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { items: true, purchases: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getShoppingListById(id: string) {
    const list = await this.db.shoppingList.findUnique({
      where: { id },
      include: {
        module: true,
        items: {
          include: {
            addedBy: { select: userSelect },
            purchasedBy: { select: userSelect },
          },
          orderBy: { createdAt: "desc" },
        },
        purchases: {
          include: {
            user: { select: userSelect },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        rotation: {
          include: {
            user: { select: userSelect },
          },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!list) {
      throw new NotFoundException("Shopping list not found");
    }

    return list;
  }

  async updateShoppingList(
    id: string,
    dto: UpdateShoppingListDto,
    userId: string,
  ) {
    const list = await this.db.shoppingList.findUnique({ where: { id } });

    if (!list) {
      throw new NotFoundException("Shopping list not found");
    }

    return this.db.shoppingList.update({
      where: { id },
      data: { name: dto.name },
      include: {
        module: true,
        items: true,
      },
    });
  }

  async deleteShoppingList(id: string, userId: string) {
    const list = await this.db.shoppingList.findUnique({ where: { id } });

    if (!list) {
      throw new NotFoundException("Shopping list not found");
    }

    await this.db.shoppingList.delete({ where: { id } });
    return { message: "Shopping list deleted successfully" };
  }

  // ==================== SHOPPING ITEMS ====================

  async addShoppingItem(dto: CreateShoppingItemDto, userId: string) {
    return this.db.shoppingItem.create({
      data: {
        shoppingListId: dto.shoppingListId,
        name: dto.name,
        quantity: dto.quantity ?? 1,
        unit: dto.unit,
        estimatedPrice: dto.estimatedPrice,
        addedById: userId,
      },
      include: {
        addedBy: { select: userSelect },
      },
    });
  }

  async updateShoppingItem(
    id: string,
    dto: UpdateShoppingItemDto,
    userId: string,
  ) {
    const item = await this.db.shoppingItem.findUnique({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.quantity !== undefined) updateData.quantity = dto.quantity;
    if (dto.unit !== undefined) updateData.unit = dto.unit;
    if (dto.estimatedPrice !== undefined)
      updateData.estimatedPrice = dto.estimatedPrice;

    if (dto.isPurchased !== undefined) {
      updateData.isPurchased = dto.isPurchased;
      if (dto.isPurchased && !item.isPurchased) {
        updateData.purchasedAt = new Date();
        updateData.purchasedById = userId;
      } else if (!dto.isPurchased) {
        updateData.purchasedAt = null;
        updateData.purchasedById = null;
      }
    }

    return this.db.shoppingItem.update({
      where: { id },
      data: updateData,
      include: {
        addedBy: { select: userSelect },
        purchasedBy: { select: userSelect },
      },
    });
  }

  async deleteShoppingItem(id: string, userId: string) {
    const item = await this.db.shoppingItem.findUnique({ where: { id } });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    await this.db.shoppingItem.delete({ where: { id } });
    return { message: "Shopping item deleted successfully" };
  }

  async toggleItemPurchased(id: string, userId: string) {
    const item = await this.db.shoppingItem.findUnique({ where: { id } });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    return this.db.shoppingItem.update({
      where: { id },
      data: {
        isPurchased: !item.isPurchased,
        purchasedAt: !item.isPurchased ? new Date() : null,
        purchasedById: !item.isPurchased ? userId : null,
      },
      include: {
        addedBy: { select: userSelect },
        purchasedBy: { select: userSelect },
      },
    });
  }

  // ==================== SHOPPING ROTATION ====================

  async createShoppingRotation(dto: CreateShoppingRotationDto, userId: string) {
    // Get the shopping list for this module
    let shoppingList = await this.db.shoppingList.findFirst({
      where: { moduleId: dto.moduleId },
    });

    // Create default shopping list if none exists
    if (!shoppingList) {
      shoppingList = await this.db.shoppingList.create({
        data: {
          moduleId: dto.moduleId,
          name: "Shared Shopping List",
        },
      });
    }

    // Create rotation entries for each user
    const rotations = await Promise.all(
      dto.userIds.map((uid, index) =>
        this.db.shoppingRotation.create({
          data: {
            userId: uid,
            shoppingListId: shoppingList.id,
            order: index,
            isCurrentTurn: index === 0,
          },
          include: {
            user: { select: userSelect },
          },
        }),
      ),
    );

    return {
      shoppingList,
      rotations,
      currentUser: rotations.find((r) => r.isCurrentTurn)?.user,
    };
  }

  async getShoppingRotation(moduleId: string) {
    const shoppingList = await this.db.shoppingList.findFirst({
      where: { moduleId },
      include: {
        rotation: {
          include: {
            user: { select: userSelect },
          },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!shoppingList) {
      throw new NotFoundException("Shopping list not found for this module");
    }

    const currentUser = shoppingList.rotation.find((r) => r.isCurrentTurn);

    return {
      shoppingList,
      rotations: shoppingList.rotation,
      currentUser: currentUser?.user,
    };
  }

  async updateShoppingRotation(
    moduleId: string,
    dto: UpdateShoppingRotationDto,
  ) {
    const shoppingList = await this.db.shoppingList.findFirst({
      where: { moduleId },
    });

    if (!shoppingList) {
      throw new NotFoundException("Shopping list not found for this module");
    }

    // Update rotation with new user order if provided
    if (dto.userIds && dto.userIds.length > 0) {
      // Delete existing rotations
      await this.db.shoppingRotation.deleteMany({
        where: { shoppingListId: shoppingList.id },
      });

      // Create new rotations
      await Promise.all(
        dto.userIds.map((uid, index) =>
          this.db.shoppingRotation.create({
            data: {
              userId: uid,
              shoppingListId: shoppingList.id,
              order: index,
              isCurrentTurn: index === (dto.currentIndex ?? 0),
            },
          }),
        ),
      );
    }

    return this.getShoppingRotation(moduleId);
  }

  async advanceShoppingRotation(moduleId: string) {
    const shoppingList = await this.db.shoppingList.findFirst({
      where: { moduleId },
      include: {
        rotation: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!shoppingList || shoppingList.rotation.length === 0) {
      throw new NotFoundException(
        "Shopping rotation not found for this module",
      );
    }

    const rotations = shoppingList.rotation;
    const currentIndex = rotations.findIndex((r) => r.isCurrentTurn);
    const nextIndex = (currentIndex + 1) % rotations.length;

    // Update current to false
    if (currentIndex >= 0) {
      await this.db.shoppingRotation.update({
        where: { id: rotations[currentIndex].id },
        data: { isCurrentTurn: false },
      });
    }

    // Update next to true
    await this.db.shoppingRotation.update({
      where: { id: rotations[nextIndex].id },
      data: { isCurrentTurn: true },
    });

    return this.getShoppingRotation(moduleId);
  }

  // ==================== SHOPPING PURCHASES ====================

  async createShoppingPurchase(dto: CreateShoppingPurchaseDto, userId: string) {
    const shoppingList = await this.db.shoppingList.findUnique({
      where: { id: dto.shoppingListId },
    });

    if (!shoppingList) {
      throw new NotFoundException("Shopping list not found");
    }

    // Count items being purchased
    let itemCount = 0;
    if (dto.itemIds && dto.itemIds.length > 0) {
      itemCount = dto.itemIds.length;
      // Mark items as purchased
      await this.db.shoppingItem.updateMany({
        where: { id: { in: dto.itemIds } },
        data: {
          isPurchased: true,
          purchasedAt: new Date(),
          purchasedById: userId,
        },
      });
    }

    // Create the purchase
    const purchase = await this.db.shoppingPurchase.create({
      data: {
        shoppingListId: dto.shoppingListId,
        userId,
        totalAmount: dto.totalAmount,
        itemCount,
        receipt: dto.receiptUrl,
      },
      include: {
        user: { select: userSelect },
        shoppingList: {
          select: { id: true, name: true, moduleId: true },
        },
      },
    });

    // Advance rotation
    try {
      await this.advanceShoppingRotation(shoppingList.moduleId);
    } catch {
      // Rotation might not exist
    }

    return purchase;
  }

  async getShoppingPurchases(shoppingListId: string) {
    return this.db.shoppingPurchase.findMany({
      where: { shoppingListId },
      include: {
        user: { select: userSelect },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getModulePurchaseHistory(moduleId: string, limit = 20) {
    const lists = await this.db.shoppingList.findMany({
      where: { moduleId },
      select: { id: true },
    });

    const listIds = lists.map((l) => l.id);

    return this.db.shoppingPurchase.findMany({
      where: { shoppingListId: { in: listIds } },
      include: {
        user: { select: userSelect },
        shoppingList: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  // ==================== STATS ====================

  async getShoppingStats(moduleId: string) {
    const lists = await this.db.shoppingList.findMany({
      where: { moduleId },
      include: {
        items: true,
        purchases: true,
      },
    });

    const totalLists = lists.length;
    const totalItems = lists.reduce((sum, l) => sum + l.items.length, 0);
    const purchasedItems = lists.reduce(
      (sum, l) => sum + l.items.filter((i) => i.isPurchased).length,
      0,
    );
    const totalSpent = lists.reduce(
      (sum, l) =>
        sum + l.purchases.reduce((pSum, p) => pSum + p.totalAmount, 0),
      0,
    );

    // Get spending by user
    const purchases = await this.db.shoppingPurchase.findMany({
      where: {
        shoppingList: { moduleId },
      },
      include: {
        user: { select: userSelect },
      },
    });

    const spendingByUser = purchases.reduce(
      (acc, p) => {
        const uId = p.userId;
        if (!acc[uId]) {
          acc[uId] = {
            user: p.user,
            totalSpent: 0,
            purchaseCount: 0,
          };
        }
        acc[uId].totalSpent += p.totalAmount;
        acc[uId].purchaseCount += 1;
        return acc;
      },
      {} as Record<string, any>,
    );

    return {
      totalLists,
      totalItems,
      purchasedItems,
      pendingItems: totalItems - purchasedItems,
      totalSpent,
      spendingByUser: Object.values(spendingByUser),
    };
  }
}
