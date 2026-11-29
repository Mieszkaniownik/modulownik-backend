import { AlertStatus } from "@prisma/client";

import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

import { DatabaseService } from "../database/database.service";
import { UploadService } from "../upload/upload.service";

const NOTIFICATION_RETENTION_DAYS = 90;
const TOKEN_RETENTION_DAYS = 7;

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly uploadService: UploadService,
  ) {}

  @Cron("0 * * * *")
  async expireAlerts(): Promise<void> {
    const result = await this.db.localAlert.updateMany({
      where: {
        status: { in: [AlertStatus.UNVERIFIED, AlertStatus.VERIFIED] },
        expiresAt: { lt: new Date() },
      },
      data: { status: AlertStatus.EXPIRED },
    });
    if (result.count > 0) {
      this.logger.log(`Expired ${String(result.count)} alerts`);
    }
  }

  @Cron("30 3 * * *")
  async pruneNotifications(): Promise<void> {
    const cutoff = new Date(
      Date.now() - NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );
    const result = await this.db.notification.deleteMany({
      where: { isRead: true, createdAt: { lt: cutoff } },
    });
    if (result.count > 0) {
      this.logger.log(`Pruned ${String(result.count)} old notifications`);
    }
  }

  @Cron("35 3 * * *")
  async pruneAuthTokens(): Promise<void> {
    const usedCutoff = new Date(
      Date.now() - TOKEN_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );
    const result = await this.db.authToken.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { usedAt: { not: null }, createdAt: { lt: usedCutoff } },
        ],
      },
    });
    if (result.count > 0) {
      this.logger.log(`Pruned ${String(result.count)} auth tokens`);
    }
  }

  @Cron("40 3 * * *")
  async cleanupUploads(): Promise<void> {
    const result = await this.uploadService.cleanupOrphans();
    if (result.deletedFiles > 0 || result.deletedRecords > 0) {
      this.logger.log(
        `Upload cleanup: removed ${String(result.deletedFiles)} orphan files, ` +
          `${String(result.deletedRecords)} stale records`,
      );
    }
  }
}
