import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ description: "User email address" })
  @IsEmail()
  @IsString()
  @MaxLength(255)
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: "User password (min 8 characters)" })
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  @IsNotEmpty()
  password: string;

  @ApiProperty({ description: "User first name" })
  @IsString()
  @MaxLength(50)
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: "User last name" })
  @IsString()
  @MaxLength(50)
  @IsNotEmpty()
  lastName: string;

  @ApiPropertyOptional({ description: "User nickname (unique)" })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  nickname?: string;

  @ApiPropertyOptional({ description: "Student ID number" })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  studentId?: string;

  @ApiPropertyOptional({ description: "Faculty name" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  faculty?: string;
}
