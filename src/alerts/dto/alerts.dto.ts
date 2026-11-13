import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

// Match the actual Prisma enum values
export enum AlertType {
  TICKET_CHECK = "TICKET_CHECK",
  PARKING_CHECK = "PARKING_CHECK",
  SPEED_CAMERA = "SPEED_CAMERA",
  POLICE = "POLICE",
  ROAD_BLOCK = "ROAD_BLOCK",
  ACCIDENT = "ACCIDENT",
  WEATHER = "WEATHER",
  OTHER = "OTHER",
}

export enum AlertStatus {
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  UNVERIFIED = "UNVERIFIED",
}

export class CreateAlertDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(AlertType)
  type: AlertType;

  @IsString()
  location: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  expiresAt?: string;
}

export class UpdateAlertDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(AlertType)
  type?: AlertType;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  expiresAt?: string;

  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;
}

export class VerifyAlertDto {
  @IsBoolean()
  isValid: boolean;
}

export class AlertQueryDto {
  @IsOptional()
  @IsEnum(AlertType)
  type?: AlertType;

  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;

  @IsOptional()
  @IsBoolean()
  includeExpired?: boolean;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}

export class NearbyAlertsQueryDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsOptional()
  @IsNumber()
  radiusKm?: number;
}
