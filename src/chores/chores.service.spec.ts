import { ForbiddenException } from "@nestjs/common";

import { ChoresService } from "./chores.service";

describe("ChoresService authorization", () => {
  const chore = { id: "c1", moduleId: "m1", points: 10 };
  const db = {
    chore: { findUnique: jest.fn(), findMany: jest.fn() },
    choreLog: { findMany: jest.fn() },
    choreAssignment: { findFirst: jest.fn() },
    user: { update: jest.fn() },
  };
  const membership = {
    assertModuleMember: jest.fn(),
    assertUserInModule: jest.fn(),
    isAdmin: jest.fn(),
    getUserModuleId: jest.fn(),
  };
  let service: ChoresService;

  beforeEach(() => {
    jest.resetAllMocks();
    db.chore.findUnique.mockResolvedValue(chore);
    db.chore.findMany.mockResolvedValue([]);
    db.choreLog.findMany.mockResolvedValue([]);
    service = new ChoresService(db as never, membership as never);
  });

  it("rejects chore logs for non-members", async () => {
    membership.assertModuleMember.mockRejectedValue(new ForbiddenException());
    await expect(service.getChoreLogs("c1", "u2")).rejects.toThrow(
      ForbiddenException,
    );
    expect(db.choreLog.findMany).not.toHaveBeenCalled();
  });

  it("rejects scoring a chore the caller is not assigned to", async () => {
    db.chore.findUnique.mockResolvedValue({
      ...chore,
      createdById: "u1",
      assignments: [],
      logs: [],
      module: {},
      createdBy: {},
    });
    db.choreAssignment.findFirst.mockResolvedValue(null);
    await expect(
      service.logChore("c1", "u2", { status: "COMPLETED" } as never),
    ).rejects.toThrow(ForbiddenException);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("scopes chore list to the caller's module", async () => {
    membership.isAdmin.mockResolvedValue(false);
    membership.getUserModuleId.mockResolvedValue("m9");
    await service.getChores({} as never, "u1");
    expect(db.chore.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ moduleId: "m9" }),
      }),
    );
  });
});
