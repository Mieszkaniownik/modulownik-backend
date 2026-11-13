import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export enum FoodCategory {
  DAIRY = "DAIRY",
  MEAT = "MEAT",
  VEGETABLES = "VEGETABLES",
  FRUITS = "FRUITS",
  BREAD = "BREAD",
  BEVERAGES = "BEVERAGES",
  SNACKS = "SNACKS",
  PREPARED_MEALS = "PREPARED_MEALS",
  FROZEN = "FROZEN",
  OTHER = "OTHER",
}

export enum FoodStatus {
  AVAILABLE = "AVAILABLE",
  RESERVED = "RESERVED",
  TAKEN = "TAKEN",
  EXPIRED = "EXPIRED",
}

export class CreateFoodListingDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(FoodCategory)
  category: FoodCategory;

  @IsString()
  quantity: string;

  @IsDateString()
  expiresAt: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsString()
  campusId?: string;

  @IsOptional()
  @IsString()
  dormId?: string;

  @IsOptional()
  @IsString()
  floorId?: string;
}

export class UpdateFoodListingDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(FoodCategory)
  category?: FoodCategory;

  @IsOptional()
  @IsString()
  quantity?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsEnum(FoodStatus)
  status?: FoodStatus;
}

export class FoodQueryDto {
  @IsOptional()
  @IsEnum(FoodCategory)
  category?: FoodCategory;

  @IsOptional()
  @IsEnum(FoodStatus)
  status?: FoodStatus;

  @IsOptional()
  @IsString()
  scope?: string;

  @IsOptional()
  @IsString()
  campusId?: string;

  @IsOptional()
  @IsString()
  dormId?: string;

  @IsOptional()
  @IsString()
  floorId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;

  @IsOptional()
  @IsString()
  expiringSoon?: string; // 'true' to show items expiring within 24h
}
