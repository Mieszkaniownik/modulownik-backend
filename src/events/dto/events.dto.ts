import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export enum EventScope {
  CAMPUS = "CAMPUS",
  DORM = "DORM",
  FLOOR = "FLOOR",
  MODULE = "MODULE",
}

export enum AttendeeStatus {
  GOING = "GOING",
  INTERESTED = "INTERESTED",
  NOT_GOING = "NOT_GOING",
}

export class CreateEventDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(5000)
  description: string;

  @IsDateString()
  startTime: string;

  @IsOptional()
  @IsDateString()
  endTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxAttendees?: number;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsEnum(EventScope)
  scope: EventScope;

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

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsDateString()
  startTime?: string;

  @IsOptional()
  @IsDateString()
  endTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxAttendees?: number;
}

export class UpdateAttendeeStatusDto {
  @IsEnum(AttendeeStatus)
  status: AttendeeStatus;
}

export class EventQueryDto {
  @IsOptional()
  @IsEnum(EventScope)
  scope?: EventScope;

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
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  upcoming?: boolean;

  @IsOptional()
  @Transform(({ value }): number | undefined =>
    typeof value === "string" ? Number.parseInt(value, 10) : (value as number),
  )
  @IsNumber()
  limit?: number;
}
