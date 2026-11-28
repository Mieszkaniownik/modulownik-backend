import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateMarketItemDto,
  MarketQueryDto,
  MarketScope,
  UpdateMarketItemDto,
} from "./dto";

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createItem(sellerId: string, dto: CreateMarketItemDto) {
    this.validateScope(dto);
    await this.membership.assertUserInLocation(sellerId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
      floorId: dto.floorId,
    });

    const item = await this.database.marketItem.create({
      data: {
        title: dto.title,
        description: dto.description,
        price: dto.price,
        category: dto.category,
        condition: dto.condition,
        listingType: dto.listingType,
        scope: dto.scope as "CAMPUS" | "DORM" | "FLOOR",
        imageUrls: dto.imageUrls || [],
        sellerId,
        campusId: dto.campusId,
        dormId: dto.dormId,
        floorId: dto.floorId,
      },
      include: this.getItemInclude(),
    });

    await this.awardPoints(sellerId, "ITEM_SOLD", 5);

    return item;
  }

  async getItems(query: MarketQueryDto) {
    const limit = Number(query.limit) || 20;

    const where: Record<string, unknown> = {
      isAvailable: query.isAvailable !== false,
    };

    if (query.category) {
      where.category = query.category;
    }

    if (query.listingType) {
      where.listingType = query.listingType;
    }

    if (query.scope) {
      where.scope = query.scope;
    }

    if (query.floorId) {
      where.floorId = query.floorId;
    } else if (query.dormId) {
      where.dormId = query.dormId;
    } else if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {};
      if (query.minPrice !== undefined) {
        (where.price as Record<string, number>).gte = query.minPrice;
      }
      if (query.maxPrice !== undefined) {
        (where.price as Record<string, number>).lte = query.maxPrice;
      }
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const items = await this.database.marketItem.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: this.getItemInclude(),
    });

    return {
      items,
      nextCursor:
        items.length === limit ? items.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getItemById(id: string) {
    const item = await this.database.marketItem.findUnique({
      where: { id },
      include: {
        ...this.getItemInclude(),
        seller: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
            points: true,
            room: {
              include: {
                module: {
                  include: {
                    floor: {
                      include: {
                        dorm: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException("Item not found");
    }

    return item;
  }

  async updateItem(id: string, userId: string, dto: UpdateMarketItemDto) {
    const item = await this.database.marketItem.findUnique({
      where: { id },
      select: { sellerId: true },
    });

    if (!item) {
      throw new NotFoundException("Item not found");
    }

    if (item.sellerId !== userId) {
      throw new ForbiddenException("You can only edit your own listings");
    }

    return this.database.marketItem.update({
      where: { id },
      data: dto,
      include: this.getItemInclude(),
    });
  }

  async deleteItem(id: string, userId: string, isAdmin: boolean) {
    const item = await this.database.marketItem.findUnique({
      where: { id },
      select: { sellerId: true },
    });

    if (!item) {
      throw new NotFoundException("Item not found");
    }

    if (item.sellerId !== userId && !isAdmin) {
      throw new ForbiddenException("You can only delete your own listings");
    }

    await this.database.marketItem.delete({ where: { id } });
    return { success: true };
  }

  async markAsSold(id: string, userId: string) {
    const item = await this.database.marketItem.findUnique({
      where: { id },
      select: { sellerId: true, listingType: true },
    });

    if (!item) {
      throw new NotFoundException("Item not found");
    }

    if (item.sellerId !== userId) {
      throw new ForbiddenException("You can only mark your own items as sold");
    }

    const updatedItem = await this.database.marketItem.update({
      where: { id },
      data: { isAvailable: false },
      include: this.getItemInclude(),
    });

    const points = item.listingType === "GIVE_AWAY" ? 20 : 10;
    const action =
      item.listingType === "GIVE_AWAY" ? "ITEM_GIVEN" : "ITEM_SOLD";
    await this.awardPoints(userId, action, points);

    return updatedItem;
  }

  async getMyListings(userId: string) {
    return this.database.marketItem.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      include: this.getItemInclude(),
    });
  }

  private getItemInclude() {
    return {
      seller: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      campus: { select: { id: true, name: true } },
      dorm: { select: { id: true, name: true } },
      floor: { select: { id: true, number: true } },
    };
  }

  private validateScope(dto: CreateMarketItemDto) {
    switch (dto.scope) {
      case MarketScope.CAMPUS: {
        if (!dto.campusId) {
          throw new ForbiddenException("campusId required for campus scope");
        }
        break;
      }
      case MarketScope.DORM: {
        if (!dto.dormId) {
          throw new ForbiddenException("dormId required for dorm scope");
        }
        break;
      }
      case MarketScope.FLOOR: {
        if (!dto.floorId) {
          throw new ForbiddenException("floorId required for floor scope");
        }
        break;
      }
    }
  }

  private async awardPoints(userId: string, action: string, points: number) {
    await this.database.$transaction([
      this.database.pointLog.create({
        data: {
          userId,
          action: action as "ITEM_SOLD" | "ITEM_GIVEN",
          points,
        },
      }),
      this.database.user.update({
        where: { id: userId },
        data: { points: { increment: points } },
      }),
    ]);
  }
}
