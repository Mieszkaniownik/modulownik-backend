import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export enum ItemCategory {
  ELECTRONICS = "ELECTRONICS",
  FURNITURE = "FURNITURE",
  BOOKS = "BOOKS",
  CLOTHING = "CLOTHING",
  FOOD = "FOOD",
  KITCHEN = "KITCHEN",
  OTHER = "OTHER",
}

export enum ItemCondition {
  NEW = "NEW",
  LIKE_NEW = "LIKE_NEW",
  GOOD = "GOOD",
  FAIR = "FAIR",
  POOR = "POOR",
}

export enum ListingType {
  SELL = "SELL",
  GIVE_AWAY = "GIVE_AWAY",
  TRADE = "TRADE",
  WANTED = "WANTED",
}

export enum MarketScope {
  CAMPUS = "CAMPUS",
  DORM = "DORM",
  FLOOR = "FLOOR",
}

export class CreateMarketItemDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(2000)
  description: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsEnum(ItemCategory)
  category: ItemCategory;

  @IsEnum(ItemCondition)
  condition: ItemCondition;

  @IsEnum(ListingType)
  listingType: ListingType;

  @IsEnum(MarketScope)
  scope: MarketScope;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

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

export class UpdateMarketItemDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsEnum(ItemCondition)
  condition?: ItemCondition;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];
}

export class MarketQueryDto {
  @IsOptional()
  @IsEnum(ItemCategory)
  category?: ItemCategory;

  @IsOptional()
  @IsEnum(ListingType)
  listingType?: ListingType;

  @IsOptional()
  @IsEnum(MarketScope)
  scope?: MarketScope;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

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
  @IsNumber()
  minPrice?: number;

  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  limit?: number;
}
