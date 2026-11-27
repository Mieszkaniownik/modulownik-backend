import { IsEmail, IsNotEmpty, IsString, MaxLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

export class ForgotPasswordDto {
  @ApiProperty({ description: "Email address of the account" })
  @IsEmail()
  @IsString()
  @MaxLength(255)
  @IsNotEmpty()
  email: string;
}
