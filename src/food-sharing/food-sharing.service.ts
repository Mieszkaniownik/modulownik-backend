import { PostScope, Prisma } from "@prisma/client";

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateFoodListingDto,
  FoodQueryDto,
  UpdateFoodListingDto,
} from "./dto";

@Injectable()
export class FoodSharingService {
  constructor(
    private database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createListing(userId: string, dto: CreateFoodListingDto) {
    await this.membership.assertUserInLocation(userId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
      floorId: dto.floorId,
    });

    return this.database.foodListing.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        quantity: dto.quantity,
        expiresAt: new Date(dto.expiresAt),
        imageUrls: dto.imageUrls || [],
        location: dto.location,
        scope: (dto.scope as PostScope | undefined) ?? PostScope.FLOOR,
        campusId: dto.campusId,
        dormId: dto.dormId,
        floorId: dto.floorId,
        ownerId: userId,
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async getListings(query: FoodQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.FoodListingWhereInput = {};

    where.status = query.status || "AVAILABLE";

    if (query.category) {
      where.category = query.category;
    }

    if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.dormId) {
      where.dormId = query.dormId;
    }

    if (query.floorId) {
      where.floorId = query.floorId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    if (query.expiringSoon === "true") {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      where.expiresAt = {
        gte: now,
        lte: tomorrow,
      };
    } else {
      where.expiresAt = { gte: new Date() };
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const listings = await this.database.foodListing.findMany({
      where,
      take: limit,
      orderBy: [{ expiresAt: "asc" }, { createdAt: "desc" }], // Show expiring soon first
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
        reservedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return {
      listings,
      nextCursor:
        listings.length === limit
          ? listings.at(-1)?.createdAt.toISOString()
          : null,
    };
  }

  async getListingById(id: string) {
    const listing = await this.database.foodListing.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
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
        reservedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    return listing;
  }

  async getMyListings(userId: string) {
    return this.database.foodListing.findMany({
      where: { ownerId: userId },
      include: {
        reservedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateListing(
    userId: string,
    listingId: string,
    dto: UpdateFoodListingDto,
  ) {
    const listing = await this.database.foodListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException("You can only update your own listings");
    }

    return this.database.foodListing.update({
      where: { id: listingId },
      data: {
        ...dto,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async reserveListing(userId: string, listingId: string) {
    const listing = await this.database.foodListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    if (listing.ownerId === userId) {
      throw new BadRequestException("You cannot reserve your own listing");
    }

    if (listing.status !== "AVAILABLE") {
      throw new BadRequestException("This listing is no longer available");
    }

    if (new Date(listing.expiresAt) < new Date()) {
      throw new BadRequestException("This food has expired");
    }

    return this.database.foodListing.update({
      where: { id: listingId },
      data: {
        status: "RESERVED",
        reservedById: userId,
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        reservedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async cancelReservation(userId: string, listingId: string) {
    const listing = await this.database.foodListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    if (listing.ownerId !== userId && listing.reservedById !== userId) {
      throw new ForbiddenException(
        "You are not authorized to cancel this reservation",
      );
    }

    if (listing.status !== "RESERVED") {
      throw new BadRequestException("This listing is not reserved");
    }

    return this.database.foodListing.update({
      where: { id: listingId },
      data: {
        status: "AVAILABLE",
        reservedById: null,
      },
    });
  }

  async markAsTaken(userId: string, listingId: string) {
    const listing = await this.database.foodListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException("Only the owner can mark as taken");
    }

    return this.database.foodListing.update({
      where: { id: listingId },
      data: { status: "TAKEN" },
    });
  }

  async deleteListing(userId: string, listingId: string) {
    const listing = await this.database.foodListing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException("Food listing not found");
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException("You can only delete your own listings");
    }

    await this.database.foodListing.delete({
      where: { id: listingId },
    });

    return { success: true };
  }

  async getStats(campusId?: string, dormId?: string) {
    const where: Prisma.FoodListingWhereInput = { status: "TAKEN" };

    if (campusId) {
      where.campusId = campusId;
    }
    if (dormId) {
      where.dormId = dormId;
    }

    const takenCount = await this.database.foodListing.count({ where });

    const expiredWhere: Prisma.FoodListingWhereInput = { status: "EXPIRED" };
    if (campusId) {
      expiredWhere.campusId = campusId;
    }
    if (dormId) {
      expiredWhere.dormId = dormId;
    }

    const expiredCount = await this.database.foodListing.count({
      where: expiredWhere,
    });

    return {
      itemsShared: takenCount,
      itemsExpired: expiredCount,
      wastePreventedRate:
        takenCount > 0
          ? ((takenCount / (takenCount + expiredCount)) * 100).toFixed(1)
          : 0,
    };
  }
}
