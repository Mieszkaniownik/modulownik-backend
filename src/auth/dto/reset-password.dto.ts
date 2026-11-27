import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

export class ResetPasswordDto {
  @ApiProperty({ description: "Password reset token from the email link" })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ description: "New password (min 8 characters)" })
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  @IsNotEmpty()
  password: string;
}
