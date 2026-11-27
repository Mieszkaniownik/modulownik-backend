import {
  Prisma,
  AlertStatus as PrismaAlertStatus,
  AlertType as PrismaAlertType,
} from "@prisma/client";

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import {
  AlertQueryDto,
  CreateAlertDto,
  UpdateAlertDto,
  VerifyAlertDto,
} from "./dto";

@Injectable()
export class AlertsService {
  constructor(private database: DatabaseService) {}

  async createAlert(userId: string, dto: CreateAlertDto) {
    return this.database.localAlert.create({
      data: {
        type: dto.type as PrismaAlertType,
        title: dto.title,
        description: dto.description,
        location: dto.location,
        latitude: dto.latitude,
        longitude: dto.longitude,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        status: PrismaAlertStatus.UNVERIFIED,
        authorId: userId,
      },
      include: this.getAlertInclude(),
    });
  }

  async getAlerts(query: AlertQueryDto) {
    const limit = Number(query.limit) || 20;
    const where: Prisma.LocalAlertWhereInput = {};

    if (query.type) {
      where.type = query.type as PrismaAlertType;
    }
    if (query.status) {
      where.status = query.status as PrismaAlertStatus;
    }

    if (!query.includeExpired) {
      where.OR = [{ expiresAt: null }, { expiresAt: { gt: new Date() } }];
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const alerts = await this.database.localAlert.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: this.getAlertInclude(),
    });

    const alertsWithStats = alerts.map((alert) => {
      const validCount = alert.verifications.filter((v) => v.isValid).length;
      const invalidCount = alert.verifications.filter((v) => !v.isValid).length;
      return {
        ...alert,
        verifiedCount: validCount,
        disputedCount: invalidCount,
      };
    });

    return {
      alerts: alertsWithStats,
      nextCursor:
        alerts.length === limit ? alerts.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getAlertById(alertId: string) {
    const alert = await this.database.localAlert.findUnique({
      where: { id: alertId },
      include: this.getAlertInclude(),
    });
    if (!alert) {
      throw new NotFoundException("Alert not found");
    }

    const validCount = alert.verifications.filter((v) => v.isValid).length;
    const invalidCount = alert.verifications.filter((v) => !v.isValid).length;

    return {
      ...alert,
      verifiedCount: validCount,
      disputedCount: invalidCount,
    };
  }

  async getMyAlerts(userId: string) {
    const alerts = await this.database.localAlert.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: "desc" },
      include: this.getAlertInclude(),
    });

    return alerts.map((alert) => {
      const validCount = alert.verifications.filter((v) => v.isValid).length;
      const invalidCount = alert.verifications.filter((v) => !v.isValid).length;
      return {
        ...alert,
        verifiedCount: validCount,
        disputedCount: invalidCount,
      };
    });
  }

  async updateAlert(userId: string, alertId: string, dto: UpdateAlertDto) {
    const alert = await this.database.localAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException("Alert not found");
    }
    if (alert.authorId !== userId) {
      throw new BadRequestException("You can only update your own alerts");
    }

    const data: Prisma.LocalAlertUncheckedUpdateInput = {};
    if (dto.title) {
      data.title = dto.title;
    }
    if (dto.description !== undefined) {
      data.description = dto.description;
    }
    if (dto.type) {
      data.type = dto.type as PrismaAlertType;
    }
    if (dto.location) {
      data.location = dto.location;
    }
    if (dto.latitude !== undefined) {
      data.latitude = dto.latitude;
    }
    if (dto.longitude !== undefined) {
      data.longitude = dto.longitude;
    }
    if (dto.expiresAt) {
      data.expiresAt = new Date(dto.expiresAt);
    }
    if (dto.status) {
      data.status = dto.status as PrismaAlertStatus;
    }

    return this.database.localAlert.update({
      where: { id: alertId },
      data,
      include: this.getAlertInclude(),
    });
  }

  async deleteAlert(userId: string, alertId: string) {
    const alert = await this.database.localAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException("Alert not found");
    }
    if (alert.authorId !== userId) {
      throw new BadRequestException("You can only delete your own alerts");
    }
    await this.database.localAlert.delete({ where: { id: alertId } });
    return { success: true };
  }

  async verifyAlert(userId: string, alertId: string, dto: VerifyAlertDto) {
    const alert = await this.database.localAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException("Alert not found");
    }
    if (alert.authorId === userId) {
      throw new BadRequestException("You cannot verify your own alert");
    }

    const existing = await this.database.alertVerification.findUnique({
      where: { alertId_userId: { alertId, userId } },
    });

    await (existing
      ? this.database.alertVerification.update({
          where: { id: existing.id },
          data: { isValid: dto.isValid },
        })
      : this.database.alertVerification.create({
          data: { alertId, userId, isValid: dto.isValid },
        }));

    await this.updateAlertStatusFromVerifications(alertId);

    return this.getAlertById(alertId);
  }

  async getUserVerification(userId: string, alertId: string) {
    const verification = await this.database.alertVerification.findUnique({
      where: { alertId_userId: { alertId, userId } },
    });
    return { verification };
  }

  async removeVerification(userId: string, alertId: string) {
    const verification = await this.database.alertVerification.findUnique({
      where: { alertId_userId: { alertId, userId } },
    });
    if (!verification) {
      throw new NotFoundException("Verification not found");
    }
    await this.database.alertVerification.delete({
      where: { id: verification.id },
    });
    await this.updateAlertStatusFromVerifications(alertId);
    return { success: true };
  }

  async getNearbyAlerts(latitude: number, longitude: number, radiusKm = 5) {
    const alerts = await this.database.localAlert.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      include: this.getAlertInclude(),
    });

    return alerts
      .filter((alert) => {
        if (!alert.latitude || !alert.longitude) {
          return false;
        }
        const distance = this.calculateDistance(
          latitude,
          longitude,
          alert.latitude,
          alert.longitude,
        );
        return distance <= radiusKm;
      })
      .map((alert) => {
        const validCount = alert.verifications.filter((v) => v.isValid).length;
        const invalidCount = alert.verifications.filter(
          (v) => !v.isValid,
        ).length;
        return {
          ...alert,
          verifiedCount: validCount,
          disputedCount: invalidCount,
        };
      });
  }

  async expireAlert(userId: string, alertId: string) {
    const alert = await this.database.localAlert.findUnique({
      where: { id: alertId },
    });
    if (!alert) {
      throw new NotFoundException("Alert not found");
    }
    if (alert.authorId !== userId) {
      throw new BadRequestException("Only the author can expire the alert");
    }

    return this.database.localAlert.update({
      where: { id: alertId },
      data: { status: PrismaAlertStatus.EXPIRED },
      include: this.getAlertInclude(),
    });
  }

  async getAlertStats() {
    const [total, verified, unverified, expired] = await Promise.all([
      this.database.localAlert.count(),
      this.database.localAlert.count({
        where: { status: PrismaAlertStatus.VERIFIED },
      }),
      this.database.localAlert.count({
        where: { status: PrismaAlertStatus.UNVERIFIED },
      }),
      this.database.localAlert.count({
        where: { status: PrismaAlertStatus.EXPIRED },
      }),
    ]);

    return { total, verified, unverified, expired };
  }

  private async updateAlertStatusFromVerifications(alertId: string) {
    const verifications = await this.database.alertVerification.findMany({
      where: { alertId },
    });
    const validCount = verifications.filter((v) => v.isValid).length;
    const total = verifications.length;

    let status: PrismaAlertStatus = PrismaAlertStatus.UNVERIFIED;
    if (total >= 3 && validCount / total >= 0.7) {
      status = PrismaAlertStatus.VERIFIED;
    }

    await this.database.localAlert.update({
      where: { id: alertId },
      data: { status },
    });
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private getAlertInclude() {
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
      _count: { select: { verifications: true } },
      verifications: { select: { isValid: true } },
    };
  }
}
