import { Prisma } from "@prisma/client";

import { ConflictException, NotFoundException } from "@nestjs/common";

import { LocationsService, generateInviteCode } from "./locations.service";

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

  describe("joinRoomByInviteCode", () => {
    const tx = {
      room: { findUnique: jest.fn() },
      user: { findUnique: jest.fn(), count: jest.fn(), update: jest.fn() },
    };
    beforeEach(() => {
      (db as Record<string, unknown>).$transaction = jest.fn(
        (fn: (t: typeof tx) => unknown) => fn(tx),
      );
    });

    it("404s malformed and unknown codes identically", async () => {
      await expect(service.joinRoomByInviteCode("u1", "abc")).rejects.toThrow(
        new NotFoundException("Invalid invite code"),
      );
      tx.room.findUnique.mockResolvedValue(null);
      await expect(
        service.joinRoomByInviteCode("u1", "ABCDEFGH"),
      ).rejects.toThrow(new NotFoundException("Invalid invite code"));
    });

    it("refuses users who already have a room", async () => {
      tx.room.findUnique.mockResolvedValue({ id: "r1", capacity: 2 });
      tx.user.findUnique.mockResolvedValue({ roomId: "r0" });
      await expect(
        service.joinRoomByInviteCode("u1", "ABCDEFGH"),
      ).rejects.toThrow(ConflictException);
      expect(tx.user.update).not.toHaveBeenCalled();
    });

    it("refuses full rooms", async () => {
      tx.room.findUnique.mockResolvedValue({ id: "r1", capacity: 2 });
      tx.user.findUnique.mockResolvedValue({ roomId: null });
      tx.user.count.mockResolvedValue(2);
      await expect(
        service.joinRoomByInviteCode("u1", "ABCDEFGH"),
      ).rejects.toThrow(ConflictException);
    });

    it("joins with a normalised code", async () => {
      tx.room.findUnique.mockResolvedValue({ id: "r1", capacity: 2 });
      tx.user.findUnique.mockResolvedValue({ roomId: null });
      tx.user.count.mockResolvedValue(1);
      tx.user.update.mockResolvedValue({ id: "u1", roomId: "r1" });
      await service.joinRoomByInviteCode("u1", "abcd-efgh");
      expect(tx.room.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { inviteCode: "ABCDEFGH" } }),
      );
      expect(tx.user.update).toHaveBeenCalled();
    });
  });

  it("generates 8-char codes from the safe alphabet", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateInviteCode()).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    }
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
