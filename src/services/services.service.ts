import {
  PostScope,
  Prisma,
  BookingStatus as PrismaBookingStatus,
} from "@prisma/client";

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  BookingStatus,
  CreateBookingDto,
  CreateProviderDto,
  CreateServiceListingDto,
  CreateServiceReviewDto,
  ServiceQueryDto,
  UpdateBookingStatusDto,
  UpdateProviderDto,
  UpdateServiceListingDto,
} from "./dto";

@Injectable()
export class ServicesService {
  constructor(
    private database: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createProvider(userId: string, dto: CreateProviderDto) {
    const existing = await this.database.serviceProvider.findUnique({
      where: { userId },
    });

    if (existing) {
      throw new BadRequestException(
        "You already have a service provider profile",
      );
    }

    return this.database.serviceProvider.create({
      data: {
        userId,
        bio: dto.bio,
        skills: dto.skills,
        hourlyRate: dto.hourlyRate,
      },
      include: {
        user: {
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

  async getProvider(providerId: string) {
    const provider = await this.database.serviceProvider.findUnique({
      where: { id: providerId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
        services: {
          where: { isActive: true },
        },
        reviews: {
          include: {
            reviewer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!provider) {
      throw new NotFoundException("Service provider not found");
    }

    return provider;
  }

  async getMyProvider(userId: string) {
    return this.database.serviceProvider.findUnique({
      where: { userId },
      include: {
        services: true,
        bookings: {
          include: {
            client: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
            service: true,
          },
          orderBy: { scheduledAt: "desc" },
        },
      },
    });
  }

  async updateProvider(userId: string, dto: UpdateProviderDto) {
    const provider = await this.database.serviceProvider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new NotFoundException("You do not have a service provider profile");
    }

    return this.database.serviceProvider.update({
      where: { userId },
      data: dto,
      include: {
        user: {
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

  async createServiceListing(userId: string, dto: CreateServiceListingDto) {
    const provider = await this.database.serviceProvider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new BadRequestException("You must create a provider profile first");
    }

    await this.membership.assertUserInLocation(userId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
    });

    return this.database.serviceListing.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        price: dto.price,
        priceType: dto.priceType || "per_hour",
        imageUrls: dto.imageUrls || [],
        scope: (dto.scope as PostScope | undefined) ?? PostScope.CAMPUS,
        campusId: dto.campusId,
        dormId: dto.dormId,
        providerId: provider.id,
      },
      include: {
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async getServices(query: ServiceQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.ServiceListingWhereInput = { isActive: true };

    if (query.category) {
      where.category = query.category;
    }

    if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.dormId) {
      where.dormId = query.dormId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
      ];
    }

    if (query.minRating) {
      where.provider = {
        rating: { gte: Number(query.minRating) },
      };
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const services = await this.database.serviceListing.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    return {
      services,
      nextCursor:
        services.length === limit
          ? services.at(-1)?.createdAt.toISOString()
          : null,
    };
  }

  async getServiceById(id: string) {
    const service = await this.database.serviceListing.findUnique({
      where: { id },
      include: {
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
            reviews: {
              include: {
                reviewer: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatarUrl: true,
                  },
                },
              },
              orderBy: { createdAt: "desc" },
              take: 5,
            },
          },
        },
      },
    });

    if (!service) {
      throw new NotFoundException("Service not found");
    }

    return service;
  }

  async updateServiceListing(
    userId: string,
    serviceId: string,
    dto: UpdateServiceListingDto,
  ) {
    const service = await this.database.serviceListing.findUnique({
      where: { id: serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException("Service not found");
    }

    if (service.provider.userId !== userId) {
      throw new ForbiddenException("You can only update your own services");
    }

    return this.database.serviceListing.update({
      where: { id: serviceId },
      data: dto,
    });
  }

  async deleteServiceListing(userId: string, serviceId: string) {
    const service = await this.database.serviceListing.findUnique({
      where: { id: serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException("Service not found");
    }

    if (service.provider.userId !== userId) {
      throw new ForbiddenException("You can only delete your own services");
    }

    await this.database.serviceListing.delete({
      where: { id: serviceId },
    });

    return { success: true };
  }

  async createBooking(clientId: string, dto: CreateBookingDto) {
    const service = await this.database.serviceListing.findUnique({
      where: { id: dto.serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException("Service not found");
    }

    if (!service.isActive) {
      throw new BadRequestException("This service is not available");
    }

    if (service.provider.userId === clientId) {
      throw new BadRequestException("You cannot book your own service");
    }

    return this.database.serviceBooking.create({
      data: {
        serviceId: dto.serviceId,
        providerId: service.providerId,
        clientId,
        scheduledAt: new Date(dto.scheduledAt),
        duration: dto.duration,
        notes: dto.notes,
        price: service.price,
      },
      include: {
        service: true,
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  }

  async getMyBookings(userId: string) {
    return this.database.serviceBooking.findMany({
      where: { clientId: userId },
      include: {
        service: true,
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
        review: true,
      },
      orderBy: { scheduledAt: "desc" },
    });
  }

  async updateBookingStatus(
    userId: string,
    bookingId: string,
    dto: UpdateBookingStatusDto,
  ) {
    const booking = await this.database.serviceBooking.findUnique({
      where: { id: bookingId },
      include: { provider: true },
    });

    if (!booking) {
      throw new NotFoundException("Booking not found");
    }

    const isProvider = booking.provider.userId === userId;
    const isClient = booking.clientId === userId;

    if (!isProvider && !isClient) {
      throw new ForbiddenException("You are not part of this booking");
    }

    if (
      dto.status === BookingStatus.CANCELLED &&
      !isClient &&
      booking.status !== PrismaBookingStatus.PENDING
    ) {
      throw new BadRequestException(
        "Only the client can cancel or provider during pending",
      );
    }

    const updated = await this.database.serviceBooking.update({
      where: { id: bookingId },
      data: { status: dto.status },
      include: {
        service: true,
        provider: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    return updated;
  }

  async createReview(userId: string, dto: CreateServiceReviewDto) {
    const booking = await this.database.serviceBooking.findUnique({
      where: { id: dto.bookingId },
      include: { review: true },
    });

    if (!booking) {
      throw new NotFoundException("Booking not found");
    }

    if (booking.clientId !== userId) {
      throw new ForbiddenException("You can only review your own bookings");
    }

    if (booking.status !== "COMPLETED") {
      throw new BadRequestException("You can only review completed bookings");
    }

    if (booking.review) {
      throw new BadRequestException("You have already reviewed this booking");
    }

    const review = await this.database.serviceReview.create({
      data: {
        bookingId: dto.bookingId,
        providerId: booking.providerId,
        reviewerId: userId,
        rating: dto.rating,
        comment: dto.comment,
      },
    });

    const reviews = await this.database.serviceReview.findMany({
      where: { providerId: booking.providerId },
    });

    const avgRating =
      reviews.reduce((accumulator, r) => accumulator + r.rating, 0) /
      reviews.length;

    await this.database.serviceProvider.update({
      where: { id: booking.providerId },
      data: {
        rating: avgRating,
        totalReviews: reviews.length,
      },
    });

    return review;
  }

  async getProviderReviews(providerId: string) {
    return this.database.serviceReview.findMany({
      where: { providerId },
      include: {
        reviewer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        booking: {
          include: {
            service: {
              select: {
                title: true,
                category: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
