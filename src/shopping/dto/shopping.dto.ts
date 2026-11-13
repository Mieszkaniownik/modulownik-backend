import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from "class-validator";

// ==================== SHOPPING LIST DTOs ====================

export class CreateShoppingListDto {
  @IsString()
  moduleId: string;

  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateShoppingListDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// ==================== SHOPPING ITEM DTOs ====================

export class CreateShoppingItemDto {
  @IsString()
  shoppingListId: string;

  @IsString()
  name: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  quantity?: number;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  estimatedPrice?: number;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateShoppingItemDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  quantity?: number;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  estimatedPrice?: number;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsBoolean()
  @IsOptional()
  isPurchased?: boolean;
}

// ==================== SHOPPING ROTATION DTOs ====================

export class CreateShoppingRotationDto {
  @IsString()
  moduleId: string;

  @IsArray()
  @IsUUID("4", { each: true })
  userIds: string[];
}

export class UpdateShoppingRotationDto {
  @IsArray()
  @IsUUID("4", { each: true })
  @IsOptional()
  userIds?: string[];

  @IsNumber()
  @IsOptional()
  @Min(0)
  currentIndex?: number;
}

// ==================== SHOPPING PURCHASE DTOs ====================

export class CreateShoppingPurchaseDto {
  @IsString()
  shoppingListId: string;

  @IsNumber()
  @Min(0)
  totalAmount: number;

  @IsString()
  @IsOptional()
  receiptUrl?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsArray()
  @IsUUID("4", { each: true })
  @IsOptional()
  itemIds?: string[];
}

// ==================== QUERY DTOs ====================

export class ShoppingListQueryDto {
  @IsString()
  @IsOptional()
  moduleId?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
