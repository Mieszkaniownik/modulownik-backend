import { Test } from "@nestjs/testing";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import { FinanceService } from "./finance.service";

const user = (id: string) => ({
  id,
  firstName: id,
  lastName: "Test",
  nickname: null,
  avatarUrl: null,
});

interface SplitCreateArg {
  data: { userId: string; amount: number };
}

function expense(
  paidById: string,
  amount: number,
  splits: { userId: string; amount: number; isPaid?: boolean }[],
) {
  return {
    id: `exp-${paidById}-${String(amount)}`,
    amount,
    paidById,
    paidBy: user(paidById),
    splits: splits.map((split) => ({
      userId: split.userId,
      amount: split.amount,
      isPaid: split.isPaid ?? false,
      user: user(split.userId),
    })),
  };
}

describe("FinanceService money logic", () => {
  let service: FinanceService;
  let expenses: ReturnType<typeof expense>[];
  let splitCreate: jest.Mock<Promise<unknown>, [SplitCreateArg]>;
  let userFindMany: jest.Mock;

  beforeEach(async () => {
    expenses = [];
    splitCreate = jest
      .fn<Promise<unknown>, [SplitCreateArg]>()
      .mockResolvedValue({});
    userFindMany = jest
      .fn()
      .mockResolvedValue([{ id: "A" }, { id: "B" }, { id: "C" }, { id: "D" }]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        FinanceService,
        {
          provide: DatabaseService,
          useValue: {
            expense: {
              findMany: jest.fn().mockImplementation(() => {
                return Promise.resolve(expenses);
              }),
              findUnique: jest.fn().mockResolvedValue(expense("A", 100, [])),
              create: jest.fn().mockResolvedValue({ id: "new-expense" }),
            },
            expenseSplit: { create: splitCreate },
            user: { findMany: userFindMany },
          },
        },
        { provide: MembershipService, useValue: {} },
        {
          provide: MembershipService,
          useValue: {
            assertModuleMember: jest.fn(),
            assertUserInModule: jest.fn(),
            assertUserInLocation: jest.fn(),
            isAdmin: jest.fn().mockResolvedValue(false),
            getUserModuleId: jest.fn().mockResolvedValue("m1"),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(FinanceService);
  });

  it("splits an even shared expense across all members including the payer", async () => {
    await service.createExpense(
      {
        description: "Groceries",
        amount: 100,
        category: "GROCERIES",
        type: "SHARED",
        moduleId: "m1",
        splitEvenly: true,
      } as never,
      "A",
    );

    expect(splitCreate).toHaveBeenCalledTimes(4);
    const createdUserIds = splitCreate.mock.calls.map(
      (call) => call[0].data.userId,
    );
    expect(new Set(createdUserIds)).toEqual(new Set(["A", "B", "C", "D"]));
    for (const call of splitCreate.mock.calls) {
      expect(call[0].data.amount).toBe(25);
    }
  });

  it("computes net balances so they sum to zero", async () => {
    expenses = [
      expense("A", 100, [
        { userId: "A", amount: 25 },
        { userId: "B", amount: 25 },
        { userId: "C", amount: 25 },
        { userId: "D", amount: 25 },
      ]),
    ];

    const result = await service.calculateBalances({ moduleId: "m1" });
    const net = Object.fromEntries(
      result.balances.map((b) => [b.user.id, b.netBalance]),
    );

    expect(net).toEqual({ A: 75, B: -25, C: -25, D: -25 });
    expect(result.totalExpenses).toBe(100);
    expect(result.expenseCount).toBe(1);
    expect(
      result.balances.reduce((sum, b) => sum + b.netBalance, 0),
    ).toBeCloseTo(0);
  });

  it("ignores splits already marked paid when computing what is owed", async () => {
    expenses = [
      expense("A", 100, [
        { userId: "A", amount: 25 },
        { userId: "B", amount: 25 },
        { userId: "C", amount: 25, isPaid: true },
        { userId: "D", amount: 25, isPaid: true },
      ]),
    ];

    const result = await service.calculateBalances({ moduleId: "m1" });
    const net = Object.fromEntries(
      result.balances.map((b) => [b.user.id, b.netBalance]),
    );

    expect(net.A).toBe(75);
    expect(net.B).toBe(-25);
    expect(net.C).toBe(0);
    expect(net.D).toBe(0);
  });

  it("suggests the minimal set of transfers to settle debts", async () => {
    expenses = [
      expense("A", 100, [
        { userId: "A", amount: 25 },
        { userId: "B", amount: 25 },
        { userId: "C", amount: 25 },
        { userId: "D", amount: 25 },
      ]),
    ];

    const suggestions = await service.suggestSettlements("m1");

    expect(suggestions).toHaveLength(3);
    for (const suggestion of suggestions) {
      expect(suggestion).toMatchObject({ to: { id: "A" }, amount: 25 });
    }
    expect(suggestions.reduce((sum, s) => sum + s.amount, 0)).toBeCloseTo(75);
  });

  it("handles multiple payers by netting across expenses", async () => {
    expenses = [
      expense("A", 100, [
        { userId: "A", amount: 50 },
        { userId: "B", amount: 50 },
      ]),
      expense("B", 40, [
        { userId: "A", amount: 20 },
        { userId: "B", amount: 20 },
      ]),
    ];

    const result = await service.calculateBalances({ moduleId: "m1" });
    const net = Object.fromEntries(
      result.balances.map((b) => [b.user.id, b.netBalance]),
    );

    expect(net.A).toBe(30);
    expect(net.B).toBe(-30);

    const suggestions = await service.suggestSettlements("m1");
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.amount).toBe(30);
    expect(suggestions[0]?.from.id).toBe("B");
    expect(suggestions[0]?.to.id).toBe("A");
  });
});
