import { Prisma } from "@prisma/client";

import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";

import { LocationsService } from "./locations.service";

describe("LocationsService", () => {
  const db = {
    module: { findUnique: jest.fn() },
    room: { findUnique: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn(), update: jest.fn() },
  };
  let service: LocationsService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new LocationsService(db as never);
  });

  it("maps duplicate room numbers (P2002) to 409", async () => {
    db.module.findUnique.mockResolvedValue({ id: "m1" });
    db.room.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("dup", {
        code: "P2002",
        clientVersion: "x",
      }),
    );
    await expect(
      service.createRoom({ moduleId: "m1", number: "101" } as never),
    ).rejects.toThrow(ConflictException);
  });

  it("rejects self room assignment for non-admins", async () => {
    db.user.findUnique.mockResolvedValue({ isAdmin: false });
    await expect(service.selfAssignRoom("u1", "r1")).rejects.toThrow(
      ForbiddenException,
    );
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("admin assignment returns no secrets and 404s unknown users", async () => {
    db.user.findUnique.mockResolvedValueOnce(null);
    await expect(service.assignUserToRoom("nope", "r1")).rejects.toThrow(
      NotFoundException,
    );

    db.user.findUnique.mockResolvedValueOnce({ id: "u1" });
    db.room.findUnique.mockResolvedValue({
      id: "r1",
      capacity: 2,
      _count: { residents: 0 },
    });
    db.user.update.mockResolvedValue({ id: "u1" });
    await service.assignUserToRoom("u1", "r1");
    const arg = (db.user.update.mock.calls as unknown[][])[0][0] as {
      include?: unknown;
      select: Record<string, unknown>;
    };
    expect(arg.include).toBeUndefined();
    expect(arg.select.passwordHash).toBeUndefined();
    expect(arg.select.room).toBeDefined();
  });
});
