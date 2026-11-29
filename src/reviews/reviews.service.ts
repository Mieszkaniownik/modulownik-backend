import {
  Prisma,
  ReviewTargetType as PrismaReviewTargetType,
} from "@prisma/client";

import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import {
  CreateLocationReviewDto,
  CreateLocationWishDto,
  ReviewQueryDto,
  UpdateLocationReviewDto,
  UpdateLocationWishDto,
  WishQueryDto,
} from "./dto";

@Injectable()
export class ReviewsService {
  constructor(private database: DatabaseService) {}

  async createReview(userId: string, dto: CreateLocationReviewDto) {
    const existing = await this.database.locationReview.findFirst({
      where: {
        authorId: userId,
        targetType: dto.targetType as PrismaReviewTargetType,
        targetId: dto.targetId,
      },
    });

    if (existing) {
      throw new ConflictException("You have already reviewed this location");
    }

    return this.database.locationReview.create({
      data: {
        targetType: dto.targetType as PrismaReviewTargetType,
        targetId: dto.targetId,
        rating: dto.rating,
        title: dto.title,
        content: dto.content,
        pros: [],
        cons: [],
        authorId: userId,
      },
      include: this.getReviewInclude(),
    });
  }

  async getReviews(query: ReviewQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.LocationReviewWhereInput = {};

    if (query.targetType) {
      where.targetType = query.targetType as PrismaReviewTargetType;
    }
    if (query.targetId) {
      where.targetId = query.targetId;
    }
    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    let orderBy: Prisma.LocationReviewOrderByWithRelationInput = {
      createdAt: "desc",
    };
    if (query.sortBy === "highest") {
      orderBy = { rating: "desc" };
    } else if (query.sortBy === "lowest") {
      orderBy = { rating: "asc" };
    }

    const reviews = await this.database.locationReview.findMany({
      where,
      take: limit,
      orderBy,
      include: this.getReviewInclude(),
    });

    return {
      reviews,
      nextCursor:
        reviews.length === limit
          ? reviews.at(-1)?.createdAt.toISOString()
          : null,
    };
  }

  async getReviewById(id: string) {
    const review = await this.database.locationReview.findUnique({
      where: { id },
      include: this.getReviewInclude(),
    });
    if (!review) {
      throw new NotFoundException("Review not found");
    }
    return review;
  }

  async getMyReviews(userId: string) {
    return this.database.locationReview.findMany({
      where: { authorId: userId },
      include: this.getReviewInclude(),
      orderBy: { createdAt: "desc" },
    });
  }

  async updateReview(
    userId: string,
    reviewId: string,
    dto: UpdateLocationReviewDto,
  ) {
    const review = await this.database.locationReview.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException("Review not found");
    }
    if (review.authorId !== userId) {
      throw new ForbiddenException("You can only update your own reviews");
    }

    return this.database.locationReview.update({
      where: { id: reviewId },
      data: { rating: dto.rating, title: dto.title, content: dto.content },
      include: this.getReviewInclude(),
    });
  }

  async markReviewHelpful(_userId: string, reviewId: string) {
    const review = await this.database.locationReview.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException("Review not found");
    }
    return { success: true };
  }

  async deleteReview(userId: string, reviewId: string) {
    const review = await this.database.locationReview.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException("Review not found");
    }
    const user = await this.database.user.findUnique({ where: { id: userId } });
    if (!user?.isAdmin && review.authorId !== userId) {
      throw new ForbiddenException("You can only delete your own reviews");
    }
    await this.database.locationReview.delete({ where: { id: reviewId } });
    return { success: true };
  }

  async getLocationStats(targetType: string, targetId: string) {
    const reviews = await this.database.locationReview.findMany({
      where: { targetType: targetType as PrismaReviewTargetType, targetId },
    });
    if (reviews.length === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviews) {
      ratingDistribution[r.rating as keyof typeof ratingDistribution]++;
    }
    return {
      averageRating: (totalRating / reviews.length).toFixed(1),
      totalReviews: reviews.length,
      ratingDistribution,
    };
  }

  async createWish(userId: string, dto: CreateLocationWishDto) {
    return this.database.locationWish.create({
      data: {
        targetType: dto.targetType as PrismaReviewTargetType,
        targetId: dto.targetId,
        title: dto.title,
        description: dto.description,
        authorId: userId,
      },
      include: this.getWishInclude(),
    });
  }

  async getWishes(query: WishQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.LocationWishWhereInput = {};
    if (query.targetType) {
      where.targetType = query.targetType as PrismaReviewTargetType;
    }
    if (query.targetId) {
      where.targetId = query.targetId;
    }
    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }
    const orderBy: Prisma.LocationWishOrderByWithRelationInput =
      query.sortBy === "votes" ? { upvotes: "desc" } : { createdAt: "desc" };

    const wishes = await this.database.locationWish.findMany({
      where,
      take: limit,
      orderBy,
      include: this.getWishInclude(),
    });
    return {
      wishes,
      nextCursor:
        wishes.length === limit ? wishes.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getWishById(id: string) {
    const wish = await this.database.locationWish.findUnique({
      where: { id },
      include: this.getWishInclude(),
    });
    if (!wish) {
      throw new NotFoundException("Wish not found");
    }
    return wish;
  }

  async getMyWishes(userId: string) {
    return this.database.locationWish.findMany({
      where: { authorId: userId },
      include: this.getWishInclude(),
      orderBy: { createdAt: "desc" },
    });
  }

  async updateWish(userId: string, wishId: string, dto: UpdateLocationWishDto) {
    const wish = await this.database.locationWish.findUnique({
      where: { id: wishId },
    });
    if (!wish) {
      throw new NotFoundException("Wish not found");
    }
    if (wish.authorId !== userId) {
      throw new ForbiddenException("You can only update your own wishes");
    }
    return this.database.locationWish.update({
      where: { id: wishId },
      data: dto,
      include: this.getWishInclude(),
    });
  }

  async voteWish(userId: string, wishId: string) {
    const wish = await this.database.locationWish.findUnique({
      where: { id: wishId },
    });
    if (!wish) {
      throw new NotFoundException("Wish not found");
    }
    const existingVote = await this.database.wishVote.findUnique({
      where: { wishId_userId: { wishId, userId } },
    });
    if (existingVote) {
      await this.database.wishVote.delete({ where: { id: existingVote.id } });
      await this.database.locationWish.update({
        where: { id: wishId },
        data: { upvotes: { decrement: 1 } },
      });
      return { voted: false, upvotes: wish.upvotes - 1 };
    }
    await this.database.wishVote.create({ data: { wishId, userId } });
    await this.database.locationWish.update({
      where: { id: wishId },
      data: { upvotes: { increment: 1 } },
    });
    return { voted: true, upvotes: wish.upvotes + 1 };
  }

  async hasUserVotedWish(userId: string, wishId: string) {
    const vote = await this.database.wishVote.findUnique({
      where: { wishId_userId: { wishId, userId } },
    });
    return { voted: Boolean(vote) };
  }

  async deleteWish(userId: string, wishId: string) {
    const wish = await this.database.locationWish.findUnique({
      where: { id: wishId },
    });
    if (!wish) {
      throw new NotFoundException("Wish not found");
    }
    const user = await this.database.user.findUnique({ where: { id: userId } });
    if (!user?.isAdmin && wish.authorId !== userId) {
      throw new ForbiddenException("You can only delete your own wishes");
    }
    await this.database.locationWish.delete({ where: { id: wishId } });
    return { success: true };
  }

  private getReviewInclude() {
    return {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
    };
  }

  private getWishInclude() {
    return {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      _count: { select: { votes: true } },
    };
  }
}
