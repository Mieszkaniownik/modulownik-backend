import { Transform } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export enum PostType {
  ANNOUNCEMENT = "ANNOUNCEMENT",
  NOTICE = "NOTICE",
  QUESTION = "QUESTION",
  WARNING = "WARNING",
  SOCIAL = "SOCIAL",
  SERVICE = "SERVICE",
}

export enum PostScope {
  CAMPUS = "CAMPUS",
  DORM = "DORM",
  FLOOR = "FLOOR",
  MODULE = "MODULE",
}

export class CreatePostDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(5000)
  content: string;

  @IsEnum(PostType)
  type: PostType;

  @IsEnum(PostScope)
  scope: PostScope;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

  // Location IDs based on scope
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
  moduleId?: string;
}

export class UpdatePostDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  content?: string;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];
}

export class CreateCommentDto {
  @IsString()
  @MaxLength(2000)
  content: string;

  @IsString()
  postId: string;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;

  @IsOptional()
  @IsString()
  parentId?: string;
}

export class CreateReactionDto {
  @IsString()
  emoji: string;

  @IsOptional()
  @IsString()
  postId?: string;

  @IsOptional()
  @IsString()
  commentId?: string;
}

export class FeedQueryDto {
  @IsOptional()
  @IsEnum(PostScope)
  scope?: PostScope;

  @IsOptional()
  @IsEnum(PostType)
  type?: PostType;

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
  moduleId?: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Transform(({ value }): number | undefined =>
    typeof value === "string" ? Number.parseInt(value, 10) : (value as number),
  )
  @IsNumber()
  limit?: number;
}
