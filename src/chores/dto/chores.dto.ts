import { ChoreFrequency, ChoreStatus } from "@prisma/client";
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from "class-validator";

export const MAX_CHORE_POINTS = 100;

export class CreateChoreDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(ChoreFrequency)
  @IsOptional()
  frequency?: ChoreFrequency;

  @IsInt()
  @Min(1)
  @IsOptional()
  customDays?: number;

  @IsInt()
  @Min(0)
  @Max(MAX_CHORE_POINTS)
  @IsOptional()
  points?: number;

  @IsString()
  moduleId: string;

  @IsArray()
  @IsUUID("all", { each: true })
  @IsOptional()
  assignedUserIds?: string[];
}

export class UpdateChoreDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(ChoreFrequency)
  @IsOptional()
  frequency?: ChoreFrequency;

  @IsInt()
  @Min(1)
  @IsOptional()
  customDays?: number;

  @IsInt()
  @Min(0)
  @Max(MAX_CHORE_POINTS)
  @IsOptional()
  points?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class AssignChoreDto {
  @IsString()
  userId: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsInt()
  @IsOptional()
  order?: number;
}

export class LogChoreDto {
  @IsEnum(ChoreStatus)
  status: ChoreStatus;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class CreateModuleMessageDto {
  @IsString()
  content: string;

  @IsBoolean()
  @IsOptional()
  isAnonymous?: boolean;

  @IsString()
  moduleId: string;
}

export class CreateModuleMessageReplyDto {
  @IsString()
  content: string;

  @IsBoolean()
  @IsOptional()
  isAnonymous?: boolean;
}

export class ChoreQueryDto {
  @IsString()
  @IsOptional()
  moduleId?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
