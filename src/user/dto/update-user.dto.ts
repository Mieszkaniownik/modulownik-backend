import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateUserDto {
  @ApiPropertyOptional({ description: "User first name" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  firstName?: string;

  @ApiPropertyOptional({ description: "User last name" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  lastName?: string;

  @ApiPropertyOptional({ description: "User nickname (unique)" })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  nickname?: string;

  @ApiPropertyOptional({ description: "User bio/description" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({ description: "Avatar URL" })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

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
