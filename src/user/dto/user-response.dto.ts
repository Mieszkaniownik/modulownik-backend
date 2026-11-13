import { User } from "@prisma/client";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiPropertyOptional()
  nickname?: string | null;

  @ApiPropertyOptional()
  avatarUrl?: string | null;

  @ApiPropertyOptional()
  bio?: string | null;

  @ApiPropertyOptional()
  studentId?: string | null;

  @ApiPropertyOptional()
  faculty?: string | null;

  @ApiPropertyOptional()
  yearOfStudy?: number | null;

  @ApiProperty()
  isVerified: boolean;

  @ApiProperty()
  isAdmin: boolean;

  @ApiProperty()
  points: number;

  @ApiPropertyOptional()
  roomId?: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export function userToResponseDto(user: User): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    studentId: user.studentId,
    faculty: user.faculty,
    yearOfStudy: user.yearOfStudy,
    isVerified: user.isVerified,
    isAdmin: user.isAdmin,
    points: user.points,
    roomId: user.roomId,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
