import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from "class-validator";

// ==================== EXPENSE DTOs ====================

export enum ExpenseCategory {
  RENT = "RENT",
  UTILITIES = "UTILITIES",
  GROCERIES = "GROCERIES",
  HOUSEHOLD = "HOUSEHOLD",
  ENTERTAINMENT = "ENTERTAINMENT",
  TRANSPORT = "TRANSPORT",
  FOOD_DELIVERY = "FOOD_DELIVERY",
  INTERNET = "INTERNET",
  SUBSCRIPTIONS = "SUBSCRIPTIONS",
  OTHER = "OTHER",
}

export enum ExpenseType {
  PERSONAL = "PERSONAL",
  SHARED = "SHARED",
}

export class ExpenseSplitDto {
  @IsUUID()
  userId: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  percentage?: number;
}

export class CreateExpenseDto {
  @IsString()
  moduleId: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  description: string;

  @IsEnum(ExpenseCategory)
  category: ExpenseCategory;

  @IsEnum(ExpenseType)
  @IsOptional()
  type?: ExpenseType;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  date?: Date;

  @IsString()
  @IsOptional()
  receiptUrl?: string;

  @IsArray()
  @IsOptional()
  splits?: ExpenseSplitDto[];

  @IsBoolean()
  @IsOptional()
  splitEvenly?: boolean;
}

export class UpdateExpenseDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(ExpenseCategory)
  @IsOptional()
  category?: ExpenseCategory;

  @IsEnum(ExpenseType)
  @IsOptional()
  type?: ExpenseType;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  date?: Date;

  @IsString()
  @IsOptional()
  receiptUrl?: string;
}

// ==================== BUDGET DTOs ====================

export class CreateBudgetDto {
  @IsString()
  moduleId: string;

  @IsEnum(ExpenseCategory)
  category: ExpenseCategory;

  @IsNumber()
  @Min(0)
  monthlyLimit: number;

  @IsNumber()
  @IsOptional()
  month?: number;

  @IsNumber()
  @IsOptional()
  year?: number;
}

export class UpdateBudgetDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  monthlyLimit?: number;
}

// ==================== SETTLEMENT DTOs ====================

export class CreateSettlementDto {
  @IsString()
  moduleId: string;

  @IsUUID()
  fromUserId: string;

  @IsUUID()
  toUserId: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class MarkSettlementPaidDto {
  @IsBoolean()
  isPaid: boolean;

  @IsString()
  @IsOptional()
  paymentMethod?: string;
}

// ==================== QUERY DTOs ====================

export class ExpenseQueryDto {
  @IsString()
  @IsOptional()
  moduleId?: string;

  @IsUUID()
  @IsOptional()
  paidById?: string;

  @IsEnum(ExpenseCategory)
  @IsOptional()
  category?: ExpenseCategory;

  @IsEnum(ExpenseType)
  @IsOptional()
  type?: ExpenseType;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  startDate?: Date;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  endDate?: Date;
}

export class BalanceQueryDto {
  @IsString()
  moduleId: string;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  startDate?: Date;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  endDate?: Date;
}
