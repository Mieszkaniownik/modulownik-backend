import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateUserDto {
  @ApiPropertyOptional({
    description: "Unique nickname (3-32 characters: letters, digits, _ . -)",
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[\p{L}\p{N}_.-]+$/u, {
    message: "nickname may contain only letters, digits, _ . and -",
  })
  nickname?: string;

  @ApiPropertyOptional({ description: "Avatar URL" })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ description: "User bio/description" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({ description: "Faculty name" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  faculty?: string;

  @ApiPropertyOptional({ description: "Year of study (1-6)" })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(6)
  yearOfStudy?: number;

  @ApiPropertyOptional({ description: "Room ID for assignment" })
  @IsOptional()
  @IsString()
  roomId?: string;
}
