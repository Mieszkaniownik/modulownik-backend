import {
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";

export class CreateCampusDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class CreateDormDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  campusId: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class CreateFloorDto {
  @IsNumber()
  number: number;

  @IsString()
  dormId: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class CreateModuleDto {
  @IsString()
  @MaxLength(50)
  name: string;

  @IsString()
  floorId: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class CreateRoomDto {
  @IsString()
  @MaxLength(20)
  number: string;

  @IsString()
  moduleId: string;

  @IsOptional()
  @IsNumber()
  capacity?: number;
}

export class AssignRoomDto {
  @IsString()
  roomId: string;
}

export class JoinRoomDto {
  @IsString()
  @MaxLength(32)
  @Matches(/^[A-Za-z0-9 -]+$/)
  inviteCode: string;
}
