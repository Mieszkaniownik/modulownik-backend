import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export enum ReviewTargetType {
  DORM = "DORM",
  FLOOR = "FLOOR",
  ROOM = "ROOM",
  CAFETERIA = "CAFETERIA",
  LAUNDRY = "LAUNDRY",
  GYM = "GYM",
  STUDY_ROOM = "STUDY_ROOM",
  COMMON_AREA = "COMMON_AREA",
  OTHER = "OTHER",
}

export class CreateLocationReviewDto {
  @IsEnum(ReviewTargetType)
  targetType: ReviewTargetType;

  @IsString()
  targetId: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  cleanlinessRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  noiseRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  facilitiesRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  valueRating?: number;
}

export class UpdateLocationReviewDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  cleanlinessRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  noiseRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  facilitiesRating?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  valueRating?: number;
}

export class CreateLocationWishDto {
  @IsEnum(ReviewTargetType)
  targetType: ReviewTargetType;

  @IsString()
  targetId: string;

  @IsString()
  title: string;

  @IsString()
  description: string;
}

export class UpdateLocationWishDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class ReviewQueryDto {
  @IsOptional()
  @IsEnum(ReviewTargetType)
  targetType?: ReviewTargetType;

  @IsOptional()
  @IsString()
  targetId?: string;

  @IsOptional()
  @IsString()
  sortBy?: string; // 'newest', 'highest', 'lowest', 'helpful'

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}

export class WishQueryDto {
  @IsOptional()
  @IsEnum(ReviewTargetType)
  targetType?: ReviewTargetType;

  @IsOptional()
  @IsString()
  targetId?: string;

  @IsOptional()
  @IsString()
  sortBy?: string; // 'newest', 'votes'

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}
