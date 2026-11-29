import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/decorators";
import { ModuleMembershipGuard } from "../membership/module-membership.guard";
import {
  BalanceQueryDto,
  CreateBudgetDto,
  CreateExpenseDto,
  CreateSettlementDto,
  ExpenseQueryDto,
  MarkSettlementPaidDto,
  UpdateBudgetDto,
  UpdateExpenseDto,
} from "./dto";
import { FinanceService } from "./finance.service";

@Controller("finance")
@UseGuards(AuthGuard, ModuleMembershipGuard)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Post("expenses")
  async createExpense(
    @Body() dto: CreateExpenseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createExpense(dto, user.userId);
  }

  @Get("expenses")
  async getExpenses(
    @Query() query: ExpenseQueryDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.getExpenses(query, user.userId);
  }

  @Get("expenses/:id")
  async getExpenseById(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.getExpenseById(id, user.userId);
  }

  @Patch("expenses/:id")
  async updateExpense(
    @Param("id") id: string,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.updateExpense(id, dto, user.userId);
  }

  @Delete("expenses/:id")
  async deleteExpense(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.deleteExpense(id, user.userId);
  }

  @Patch("splits/:id/paid")
  async markSplitPaid(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.markSplitPaid(id, user.userId);
  }

  @Post("budgets")
  async createBudget(
    @Body() dto: CreateBudgetDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createBudget(dto, user.userId);
  }

  @Get("budgets/:moduleId")
  async getBudgets(
    @Param("moduleId") moduleId: string,
    @Query("month") month?: string,
    @Query("year") year?: string,
  ) {
    return this.financeService.getBudgets(
      moduleId,
      month ? Number.parseInt(month) : undefined,
      year ? Number.parseInt(year) : undefined,
    );
  }

  @Patch("budgets/:id")
  async updateBudget(
    @Param("id") id: string,
    @Body() dto: UpdateBudgetDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.updateBudget(id, dto, user.userId);
  }

  @Delete("budgets/:id")
  async deleteBudget(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.deleteBudget(id, user.userId);
  }

  @Post("settlements")
  async createSettlement(
    @Body() dto: CreateSettlementDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createSettlement(dto, user.userId);
  }

  @Get("settlements/:moduleId")
  async getSettlements(
    @Param("moduleId") moduleId: string,
    @Query("isPaid") isPaid?: string,
  ) {
    return this.financeService.getSettlements(
      moduleId,
      isPaid === undefined ? undefined : isPaid === "true",
    );
  }

  @Patch("settlements/:id/paid")
  async markSettlementPaid(
    @Param("id") id: string,
    @Body() dto: MarkSettlementPaidDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.markSettlementPaid(id, dto, user.userId);
  }

  @Get("balances/:moduleId")
  async calculateBalances(
    @Param("moduleId") moduleId: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const query: BalanceQueryDto = { moduleId };
    if (startDate) {
      query.startDate = new Date(startDate);
    }
    if (endDate) {
      query.endDate = new Date(endDate);
    }
    return this.financeService.calculateBalances(query);
  }

  @Get("settlements/suggest/:moduleId")
  async suggestSettlements(@Param("moduleId") moduleId: string) {
    return this.financeService.suggestSettlements(moduleId);
  }

  @Get("stats/:moduleId")
  async getFinanceStats(
    @Param("moduleId") moduleId: string,
    @Query("month") month?: string,
    @Query("year") year?: string,
  ) {
    return this.financeService.getFinanceStats(
      moduleId,
      month ? Number.parseInt(month) : undefined,
      year ? Number.parseInt(year) : undefined,
    );
  }
}
