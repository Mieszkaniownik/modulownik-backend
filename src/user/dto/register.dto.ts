import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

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

  @ApiProperty({
    description: "Unique nickname (3-32 characters: letters, digits, _ . -)",
  })
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[\p{L}\p{N}_.-]+$/u, {
    message: "nickname may contain only letters, digits, _ . and -",
  })
  nickname: string;
}
