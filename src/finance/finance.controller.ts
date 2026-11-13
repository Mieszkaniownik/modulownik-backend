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
@UseGuards(AuthGuard)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  // ==================== EXPENSES ====================

  @Post("expenses")
  createExpense(
    @Body() dto: CreateExpenseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createExpense(dto, user.userId);
  }

  @Get("expenses")
  getExpenses(@Query() query: ExpenseQueryDto) {
    return this.financeService.getExpenses(query);
  }

  @Get("expenses/:id")
  getExpenseById(@Param("id") id: string) {
    return this.financeService.getExpenseById(id);
  }

  @Patch("expenses/:id")
  updateExpense(
    @Param("id") id: string,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.updateExpense(id, dto, user.userId);
  }

  @Delete("expenses/:id")
  deleteExpense(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.deleteExpense(id, user.userId);
  }

  // ==================== EXPENSE SPLITS ====================

  @Patch("splits/:id/paid")
  markSplitPaid(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.markSplitPaid(id, user.userId);
  }

  // ==================== BUDGETS ====================

  @Post("budgets")
  createBudget(
    @Body() dto: CreateBudgetDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createBudget(dto, user.userId);
  }

  @Get("budgets/:moduleId")
  getBudgets(
    @Param("moduleId") moduleId: string,
    @Query("month") month?: string,
    @Query("year") year?: string,
  ) {
    return this.financeService.getBudgets(
      moduleId,
      month ? parseInt(month) : undefined,
      year ? parseInt(year) : undefined,
    );
  }

  @Patch("budgets/:id")
  updateBudget(@Param("id") id: string, @Body() dto: UpdateBudgetDto) {
    return this.financeService.updateBudget(id, dto);
  }

  @Delete("budgets/:id")
  deleteBudget(@Param("id") id: string) {
    return this.financeService.deleteBudget(id);
  }

  // ==================== SETTLEMENTS ====================

  @Post("settlements")
  createSettlement(
    @Body() dto: CreateSettlementDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.createSettlement(dto, user.userId);
  }

  @Get("settlements/:moduleId")
  getSettlements(
    @Param("moduleId") moduleId: string,
    @Query("isPaid") isPaid?: string,
  ) {
    return this.financeService.getSettlements(
      moduleId,
      isPaid !== undefined ? isPaid === "true" : undefined,
    );
  }

  @Patch("settlements/:id/paid")
  markSettlementPaid(
    @Param("id") id: string,
    @Body() dto: MarkSettlementPaidDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.financeService.markSettlementPaid(id, dto, user.userId);
  }

  // ==================== BALANCES ====================

  @Get("balances/:moduleId")
  calculateBalances(
    @Param("moduleId") moduleId: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const query: BalanceQueryDto = { moduleId };
    if (startDate) query.startDate = new Date(startDate);
    if (endDate) query.endDate = new Date(endDate);
    return this.financeService.calculateBalances(query);
  }

  @Get("settlements/suggest/:moduleId")
  suggestSettlements(@Param("moduleId") moduleId: string) {
    return this.financeService.suggestSettlements(moduleId);
  }

  // ==================== STATS ====================

  @Get("stats/:moduleId")
  getFinanceStats(
    @Param("moduleId") moduleId: string,
    @Query("month") month?: string,
    @Query("year") year?: string,
  ) {
    return this.financeService.getFinanceStats(
      moduleId,
      month ? parseInt(month) : undefined,
      year ? parseInt(year) : undefined,
    );
  }
}
