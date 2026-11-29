import { Prisma } from "@prisma/client";

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  BalanceQueryDto,
  CreateBudgetDto,
  CreateExpenseDto,
  CreateSettlementDto,
  ExpenseQueryDto,
  ExpenseType,
  MarkSettlementPaidDto,
  UpdateBudgetDto,
  UpdateExpenseDto,
} from "./dto";

const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  nickname: true,
  avatarUrl: true,
};

export interface UserSummary {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string | null;
  avatarUrl: string | null;
}

@Injectable()
export class FinanceService {
  constructor(
    private readonly db: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createExpense(dto: CreateExpenseDto, userId: string) {
    await this.membership.assertModuleMember(userId, dto.moduleId);

    if (dto.splits && dto.splits.length > 0) {
      for (const split of dto.splits) {
        await this.membership.assertUserInModule(split.userId, dto.moduleId);
      }
    }

    const expense = await this.db.expense.create({
      data: {
        title: dto.description,
        amount: dto.amount,
        category: dto.category,
        type: dto.type ?? "PERSONAL",
        description: dto.description,
        receipt: dto.receiptUrl,
        date: dto.date ?? new Date(),
        paidById: userId,
        moduleId: dto.moduleId,
      },
      include: {
        paidBy: { select: userSelect },
        module: true,
        splits: {
          include: {
            user: { select: userSelect },
          },
        },
      },
    });

    if (dto.type === ExpenseType.SHARED && dto.moduleId) {
      if (dto.splits && dto.splits.length > 0) {
        await Promise.all(
          dto.splits.map((split) =>
            this.db.expenseSplit.create({
              data: {
                expenseId: expense.id,
                userId: split.userId,
                amount: split.amount,
              },
            }),
          ),
        );
      } else if (dto.splitEvenly) {
        const moduleMembers = await this.db.user.findMany({
          where: {
            room: {
              module: { id: dto.moduleId },
            },
          },
          select: { id: true },
        });

        if (moduleMembers.length > 0) {
          const splitAmount = dto.amount / moduleMembers.length;
          await Promise.all(
            moduleMembers.map((member) =>
              this.db.expenseSplit.create({
                data: {
                  expenseId: expense.id,
                  userId: member.id,
                  amount: splitAmount,
                },
              }),
            ),
          );
        }
      }
    }

    return this.getExpenseById(expense.id);
  }

  async getExpenses(query: ExpenseQueryDto, userId?: string) {
    const where: Prisma.ExpenseWhereInput = {};

    if (userId) {
      const isAdmin = await this.membership.isAdmin(userId);
      if (isAdmin) {
        if (query.moduleId) {
          where.moduleId = query.moduleId;
        }
      } else {
        if (query.moduleId) {
          await this.membership.assertModuleMember(userId, query.moduleId);
        }
        const moduleId =
          query.moduleId ?? (await this.membership.getUserModuleId(userId));
        if (!moduleId) {
          return [];
        }
        where.moduleId = moduleId;
        where.OR = [{ type: "SHARED" }, { type: "PERSONAL", paidById: userId }];
      }
    }

    if (query.paidById) {
      where.paidById = query.paidById;
    }
    if (query.category) {
      where.category = query.category;
    }
    if (query.type) {
      where.type = query.type;
    }

    if (query.startDate || query.endDate) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (query.startDate) {
        dateFilter.gte = query.startDate;
      }
      if (query.endDate) {
        dateFilter.lte = query.endDate;
      }
      where.date = dateFilter;
    }

    return this.db.expense.findMany({
      where,
      include: {
        paidBy: { select: userSelect },
        module: true,
        splits: {
          include: {
            user: { select: userSelect },
          },
        },
      },
      orderBy: { date: "desc" },
    });
  }

  async getExpenseById(id: string, userId?: string) {
    const expense = await this.db.expense.findUnique({
      where: { id },
      include: {
        paidBy: { select: userSelect },
        module: true,
        splits: {
          include: {
            user: { select: userSelect },
          },
        },
      },
    });

    if (!expense) {
      throw new NotFoundException("Expense not found");
    }

    if (userId) {
      if (expense.moduleId) {
        await this.membership.assertModuleMember(userId, expense.moduleId);
      } else if (
        expense.paidById !== userId &&
        !(await this.membership.isAdmin(userId))
      ) {
        throw new ForbiddenException("You do not have access to this expense");
      }
    }

    return expense;
  }

  async updateExpense(id: string, dto: UpdateExpenseDto, userId: string) {
    const expense = await this.db.expense.findUnique({ where: { id } });

    if (!expense) {
      throw new NotFoundException("Expense not found");
    }

    if (expense.paidById !== userId) {
      throw new ForbiddenException("Only the payer can edit this expense");
    }

    const updateData: Prisma.ExpenseUncheckedUpdateInput = {};
    if (dto.amount !== undefined) {
      updateData.amount = dto.amount;
    }
    if (dto.description !== undefined) {
      updateData.description = dto.description;
      updateData.title = dto.description;
    }
    if (dto.category !== undefined) {
      updateData.category = dto.category;
    }
    if (dto.type !== undefined) {
      updateData.type = dto.type;
    }
    if (dto.date !== undefined) {
      updateData.date = dto.date;
    }
    if (dto.receiptUrl !== undefined) {
      updateData.receipt = dto.receiptUrl;
    }

    return this.db.expense.update({
      where: { id },
      data: updateData,
      include: {
        paidBy: { select: userSelect },
        module: true,
        splits: {
          include: {
            user: { select: userSelect },
          },
        },
      },
    });
  }

  async deleteExpense(id: string, userId: string) {
    const expense = await this.db.expense.findUnique({ where: { id } });

    if (!expense) {
      throw new NotFoundException("Expense not found");
    }

    if (expense.paidById !== userId) {
      throw new ForbiddenException("Only the payer can delete this expense");
    }

    await this.db.expense.delete({ where: { id } });
    return { message: "Expense deleted successfully" };
  }

  async markSplitPaid(id: string, userId: string) {
    const split = await this.db.expenseSplit.findUnique({
      where: { id },
    });

    if (!split) {
      throw new NotFoundException("Expense split not found");
    }

    if (split.userId !== userId) {
      throw new ForbiddenException("Only the split owner can mark it as paid");
    }

    return this.db.expenseSplit.update({
      where: { id },
      data: {
        isPaid: true,
        paidAt: new Date(),
      },
    });
  }

  createBudget(dto: CreateBudgetDto, userId: string) {
    return this.db.budget.create({
      data: {
        name: `${dto.category} Budget`,
        amount: dto.monthlyLimit,
        category: dto.category,
        period: "monthly",
        userId,
      },
    });
  }

  async getBudgets(moduleId: string, month?: number, year?: number) {
    const moduleUsers = await this.db.user.findMany({
      where: {
        room: {
          module: { id: moduleId },
        },
      },
      select: { id: true },
    });

    const userIds = moduleUsers.map((u) => u.id);

    const budgets = await this.db.budget.findMany({
      where: {
        userId: { in: userIds },
      },
      include: {
        user: { select: userSelect },
      },
    });

    const now = new Date();
    const targetMonth = month ?? now.getMonth() + 1;
    const targetYear = year ?? now.getFullYear();
    const startOfMonth = new Date(targetYear, targetMonth - 1, 1);
    const endOfMonth = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    const budgetsWithSpending = await Promise.all(
      budgets.map(async (budget) => {
        const spending = await this.db.expense.aggregate({
          where: {
            paidById: budget.userId,
            category: budget.category,
            date: {
              gte: startOfMonth,
              lte: endOfMonth,
            },
          },
          _sum: { amount: true },
        });

        const spent = spending._sum.amount ?? 0;

        return {
          ...budget,
          spent,
          remaining: budget.amount - spent,
          percentUsed: budget.amount > 0 ? (spent / budget.amount) * 100 : 0,
        };
      }),
    );

    return budgetsWithSpending;
  }

  async updateBudget(id: string, dto: UpdateBudgetDto, userId: string) {
    const budget = await this.db.budget.findUnique({ where: { id } });

    if (!budget) {
      throw new NotFoundException("Budget not found");
    }

    if (budget.userId !== userId && !(await this.membership.isAdmin(userId))) {
      throw new ForbiddenException("You can only update your own budgets");
    }

    return this.db.budget.update({
      where: { id },
      data: {
        amount: dto.monthlyLimit,
      },
    });
  }

  async deleteBudget(id: string, userId: string) {
    const budget = await this.db.budget.findUnique({ where: { id } });

    if (!budget) {
      throw new NotFoundException("Budget not found");
    }

    if (budget.userId !== userId && !(await this.membership.isAdmin(userId))) {
      throw new ForbiddenException("You can only delete your own budgets");
    }

    await this.db.budget.delete({ where: { id } });
    return { message: "Budget deleted successfully" };
  }

  createSettlement(dto: CreateSettlementDto, _userId: string) {
    return this.db.settlement.create({
      data: {
        fromUserId: dto.fromUserId,
        toUserId: dto.toUserId,
        amount: dto.amount,
        description: dto.notes,
        moduleId: dto.moduleId,
      },
      include: {
        fromUser: { select: userSelect },
        toUser: { select: userSelect },
      },
    });
  }

  getSettlements(moduleId: string, isSettled?: boolean) {
    const where: Prisma.SettlementWhereInput = { moduleId };
    if (isSettled !== undefined) {
      where.isSettled = isSettled;
    }

    return this.db.settlement.findMany({
      where,
      include: {
        fromUser: { select: userSelect },
        toUser: { select: userSelect },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async markSettlementPaid(
    id: string,
    dto: MarkSettlementPaidDto,
    _userId: string,
  ) {
    const settlement = await this.db.settlement.findUnique({ where: { id } });

    if (!settlement) {
      throw new NotFoundException("Settlement not found");
    }

    return this.db.settlement.update({
      where: { id },
      data: {
        isSettled: dto.isPaid,
        settledAt: dto.isPaid ? new Date() : null,
      },
      include: {
        fromUser: { select: userSelect },
        toUser: { select: userSelect },
      },
    });
  }

  async calculateBalances(query: BalanceQueryDto) {
    const { moduleId, startDate, endDate } = query;

    const expenses = await this.db.expense.findMany({
      where: {
        moduleId,
        type: "SHARED",
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        paidBy: { select: userSelect },
        splits: {
          include: {
            user: { select: userSelect },
          },
        },
      },
    });

    const balances: Record<
      string,
      { user: UserSummary; paid: number; owes: number }
    > = {};

    for (const expense of expenses) {
      const payerId = expense.paidById;

      if (!balances[payerId]) {
        balances[payerId] = { user: expense.paidBy, paid: 0, owes: 0 };
      }
      balances[payerId].paid += expense.amount;

      for (const split of expense.splits) {
        if (!balances[split.userId]) {
          balances[split.userId] = { user: split.user, paid: 0, owes: 0 };
        }
        if (!split.isPaid) {
          balances[split.userId].owes += split.amount;
        }
      }
    }

    const userBalances = Object.values(balances).map((b) => ({
      ...b,
      netBalance: b.paid - b.owes,
    }));

    return {
      balances: userBalances,
      totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
      expenseCount: expenses.length,
    };
  }

  async suggestSettlements(moduleId: string) {
    const balanceData = await this.calculateBalances({ moduleId });
    const balances = balanceData.balances;

    const debtors = balances
      .filter((b) => b.netBalance < 0)
      .sort((a, b) => a.netBalance - b.netBalance);
    const creditors = balances
      .filter((b) => b.netBalance > 0)
      .sort((a, b) => b.netBalance - a.netBalance);

    const settlements: {
      from: UserSummary;
      to: UserSummary;
      amount: number;
    }[] = [];

    let index = 0;
    let index_ = 0;

    while (index < debtors.length && index_ < creditors.length) {
      const debtor = debtors[index];
      const creditor = creditors[index_];
      const debtAmount = Math.abs(debtor.netBalance);
      const creditAmount = creditor.netBalance;

      const settlementAmount = Math.min(debtAmount, creditAmount);

      if (settlementAmount > 0.01) {
        settlements.push({
          from: debtor.user,
          to: creditor.user,
          amount: Math.round(settlementAmount * 100) / 100,
        });
      }

      debtor.netBalance += settlementAmount;
      creditor.netBalance -= settlementAmount;

      if (Math.abs(debtor.netBalance) < 0.01) {
        index++;
      }
      if (Math.abs(creditor.netBalance) < 0.01) {
        index_++;
      }
    }

    return settlements;
  }

  async getFinanceStats(moduleId: string, month?: number, year?: number) {
    const now = new Date();
    const targetMonth = month ?? now.getMonth() + 1;
    const targetYear = year ?? now.getFullYear();
    const startOfMonth = new Date(targetYear, targetMonth - 1, 1);
    const endOfMonth = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    const expenses = await this.db.expense.findMany({
      where: {
        moduleId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      include: {
        paidBy: { select: userSelect },
      },
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const sharedExpenses = expenses
      .filter((e) => e.type === "SHARED")
      .reduce((sum, e) => sum + e.amount, 0);
    const personalExpenses = expenses
      .filter((e) => e.type === "PERSONAL")
      .reduce((sum, e) => sum + e.amount, 0);

    const byCategory = expenses.reduce<
      Record<string, { category: string; amount: number; count: number }>
    >((accumulator, e) => {
      if (!accumulator[e.category]) {
        accumulator[e.category] = { category: e.category, amount: 0, count: 0 };
      }
      accumulator[e.category].amount += e.amount;
      accumulator[e.category].count += 1;
      return accumulator;
    }, {});

    const byUser = expenses.reduce<
      Record<string, { user: UserSummary; amount: number; count: number }>
    >((accumulator, e) => {
      if (!accumulator[e.paidById]) {
        accumulator[e.paidById] = { user: e.paidBy, amount: 0, count: 0 };
      }
      accumulator[e.paidById].amount += e.amount;
      accumulator[e.paidById].count += 1;
      return accumulator;
    }, {});

    return {
      totalExpenses,
      sharedExpenses,
      personalExpenses,
      expenseCount: expenses.length,
      byCategory: Object.values(byCategory),
      byUser: Object.values(byUser),
      period: {
        month: targetMonth,
        year: targetYear,
      },
    };
  }
}
