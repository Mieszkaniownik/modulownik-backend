import { User } from "@prisma/client";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  nickname: string;

  @ApiPropertyOptional()
  avatarUrl?: string | null;

  @ApiPropertyOptional()
  bio?: string | null;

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
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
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

export interface PublicUserDto {
  id: string;
  nickname: string;
  avatarUrl?: string | null;
  points: number;
}

export function userToPublicDto(user: User): PublicUserDto {
  return {
    id: user.id,
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    points: user.points,
  };
}
