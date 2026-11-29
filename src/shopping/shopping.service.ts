import { Prisma } from "@prisma/client";

import { Injectable, NotFoundException } from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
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

export interface UserSummary {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string | null;
  avatarUrl: string | null;
}

@Injectable()
export class ShoppingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createShoppingList(dto: CreateShoppingListDto, userId: string) {
    await this.membership.assertModuleMember(userId, dto.moduleId);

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

  async getShoppingLists(query: ShoppingListQueryDto, userId?: string) {
    const where: Prisma.ShoppingListWhereInput = {};

    if (userId) {
      const isAdmin = await this.membership.isAdmin(userId);
      if (isAdmin) {
        if (query.moduleId) {
          where.moduleId = query.moduleId;
        }
      } else {
        if (query.moduleId) {
          await this.membership.assertModuleMember(userId, query.moduleId);
        }
        const moduleId =
          query.moduleId ?? (await this.membership.getUserModuleId(userId));
        if (!moduleId) {
          return [];
        }
        where.moduleId = moduleId;
      }
    } else if (query.moduleId) {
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

  async getShoppingListById(id: string, userId?: string) {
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

    if (userId) {
      await this.membership.assertModuleMember(userId, list.moduleId);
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

    await this.membership.assertModuleMember(userId, list.moduleId);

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

    await this.membership.assertModuleMember(userId, list.moduleId);

    await this.db.shoppingList.delete({ where: { id } });
    return { message: "Shopping list deleted successfully" };
  }

  async addShoppingItem(dto: CreateShoppingItemDto, userId: string) {
    const list = await this.db.shoppingList.findUnique({
      where: { id: dto.shoppingListId },
    });

    if (!list) {
      throw new NotFoundException("Shopping list not found");
    }

    await this.membership.assertModuleMember(userId, list.moduleId);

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
      include: { shoppingList: true },
    });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    await this.membership.assertModuleMember(
      userId,
      item.shoppingList.moduleId,
    );

    const updateData: Prisma.ShoppingItemUncheckedUpdateInput = {};
    if (dto.name !== undefined) {
      updateData.name = dto.name;
    }
    if (dto.quantity !== undefined) {
      updateData.quantity = dto.quantity;
    }
    if (dto.unit !== undefined) {
      updateData.unit = dto.unit;
    }
    if (dto.estimatedPrice !== undefined) {
      updateData.estimatedPrice = dto.estimatedPrice;
    }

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
    const item = await this.db.shoppingItem.findUnique({
      where: { id },
      include: { shoppingList: true },
    });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    await this.membership.assertModuleMember(
      userId,
      item.shoppingList.moduleId,
    );

    await this.db.shoppingItem.delete({ where: { id } });
    return { message: "Shopping item deleted successfully" };
  }

  async toggleItemPurchased(id: string, userId: string) {
    const item = await this.db.shoppingItem.findUnique({
      where: { id },
      include: { shoppingList: true },
    });

    if (!item) {
      throw new NotFoundException("Shopping item not found");
    }

    await this.membership.assertModuleMember(
      userId,
      item.shoppingList.moduleId,
    );

    return this.db.shoppingItem.update({
      where: { id },
      data: {
        isPurchased: !item.isPurchased,
        purchasedAt: item.isPurchased ? null : new Date(),
        purchasedById: item.isPurchased ? null : userId,
      },
      include: {
        addedBy: { select: userSelect },
        purchasedBy: { select: userSelect },
      },
    });
  }

  async createShoppingRotation(
    dto: CreateShoppingRotationDto,
    _userId: string,
  ) {
    let shoppingList = await this.db.shoppingList.findFirst({
      where: { moduleId: dto.moduleId },
    });

    if (!shoppingList) {
      shoppingList = await this.db.shoppingList.create({
        data: {
          moduleId: dto.moduleId,
          name: "Shared Shopping List",
        },
      });
    }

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

    if (dto.userIds && dto.userIds.length > 0) {
      await this.db.shoppingRotation.deleteMany({
        where: { shoppingListId: shoppingList.id },
      });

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

    if (currentIndex >= 0) {
      await this.db.shoppingRotation.update({
        where: { id: rotations[currentIndex].id },
        data: { isCurrentTurn: false },
      });
    }

    await this.db.shoppingRotation.update({
      where: { id: rotations[nextIndex].id },
      data: { isCurrentTurn: true },
    });

    return this.getShoppingRotation(moduleId);
  }

  async createShoppingPurchase(dto: CreateShoppingPurchaseDto, userId: string) {
    const shoppingList = await this.db.shoppingList.findUnique({
      where: { id: dto.shoppingListId },
    });

    if (!shoppingList) {
      throw new NotFoundException("Shopping list not found");
    }

    await this.membership.assertModuleMember(userId, shoppingList.moduleId);

    let itemCount = 0;
    if (dto.itemIds && dto.itemIds.length > 0) {
      itemCount = dto.itemIds.length;
      await this.db.shoppingItem.updateMany({
        where: { id: { in: dto.itemIds } },
        data: {
          isPurchased: true,
          purchasedAt: new Date(),
          purchasedById: userId,
        },
      });
    }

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

    try {
      await this.advanceShoppingRotation(shoppingList.moduleId);
    } catch {
    }

    return purchase;
  }

  async getShoppingPurchases(shoppingListId: string, userId?: string) {
    if (userId) {
      const list = await this.db.shoppingList.findUnique({
        where: { id: shoppingListId },
      });
      if (!list) {
        throw new NotFoundException("Shopping list not found");
      }
      await this.membership.assertModuleMember(userId, list.moduleId);
    }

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
      (sum, l) => sum + l.items.filter((index) => index.isPurchased).length,
      0,
    );
    const totalSpent = lists.reduce(
      (sum, l) =>
        sum + l.purchases.reduce((pSum, p) => pSum + p.totalAmount, 0),
      0,
    );

    const purchases = await this.db.shoppingPurchase.findMany({
      where: {
        shoppingList: { moduleId },
      },
      include: {
        user: { select: userSelect },
      },
    });

    const spendingByUser = purchases.reduce<
      Record<
        string,
        { user: UserSummary; totalSpent: number; purchaseCount: number }
      >
    >((accumulator, p) => {
      const uId = p.userId;
      if (!accumulator[uId]) {
        accumulator[uId] = {
          user: p.user,
          totalSpent: 0,
          purchaseCount: 0,
        };
      }
      accumulator[uId].totalSpent += p.totalAmount;
      accumulator[uId].purchaseCount += 1;
      return accumulator;
    }, {});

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
