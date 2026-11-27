import { AlertStatus } from "@prisma/client";

import { Test } from "@nestjs/testing";

import { DatabaseService } from "../database/database.service";
import { UploadService } from "../upload/upload.service";
import { MaintenanceService } from "./maintenance.service";

describe("MaintenanceService", () => {
  interface AlertUpdateArg {
    data: { status: AlertStatus };
    where: { expiresAt: { lt: Date } };
  }
  interface NotificationDeleteArg {
    where: { isRead: boolean; createdAt: { lt: Date } };
  }

  let service: MaintenanceService;
  const alertUpdateMany = jest
    .fn<Promise<{ count: number }>, [AlertUpdateArg]>()
    .mockResolvedValue({ count: 2 });
  const notificationDeleteMany = jest
    .fn<Promise<{ count: number }>, [NotificationDeleteArg]>()
    .mockResolvedValue({ count: 3 });
  const authTokenDeleteMany = jest.fn().mockResolvedValue({ count: 4 });
  const cleanupOrphans = jest
    .fn()
    .mockResolvedValue({ deletedFiles: 1, deletedRecords: 0 });

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        MaintenanceService,
        {
          provide: DatabaseService,
          useValue: {
            localAlert: { updateMany: alertUpdateMany },
            notification: { deleteMany: notificationDeleteMany },
            authToken: { deleteMany: authTokenDeleteMany },
          },
        },
        { provide: UploadService, useValue: { cleanupOrphans } },
      ],
    }).compile();
    service = moduleRef.get(MaintenanceService);
  });

  it("marks past-expiry alerts as EXPIRED", async () => {
    await service.expireAlerts();
    expect(alertUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: AlertStatus.EXPIRED },
      }),
    );
    const argument = alertUpdateMany.mock.calls[0][0];
    expect(argument.where.expiresAt.lt).toBeInstanceOf(Date);
  });

  it("prunes only old, read notifications", async () => {
    await service.pruneNotifications();
    const argument = notificationDeleteMany.mock.calls[0][0];
    expect(argument.where.isRead).toBe(true);
    expect(argument.where.createdAt.lt).toBeInstanceOf(Date);
  });

  it("prunes expired and used auth tokens", async () => {
    await service.pruneAuthTokens();
    expect(authTokenDeleteMany).toHaveBeenCalledTimes(1);
  });

  it("runs the upload orphan cleanup", async () => {
    await service.cleanupUploads();
    expect(cleanupOrphans).toHaveBeenCalledTimes(1);
  });
});
