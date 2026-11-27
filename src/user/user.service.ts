import { User } from "@prisma/client";
import { hash } from "bcrypt";

import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { RegisterDto } from "./dto/register.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserResponseDto, userToResponseDto } from "./dto/user-response.dto";

@Injectable()
export class UserService {
  constructor(private database: DatabaseService) {}

  async create(registerDto: RegisterDto): Promise<UserResponseDto> {
    const existingUser = await this.database.user.findUnique({
      where: { email: registerDto.email },
    });
    if (existingUser) {
      throw new ConflictException("User with this email already exists");
    }

    if (registerDto.nickname) {
      const existingNickname = await this.database.user.findUnique({
        where: { nickname: registerDto.nickname },
      });
      if (existingNickname) {
        throw new ConflictException("Nickname is already taken");
      }
    }

    const passwordHash = await hash(registerDto.password, 10);

    const user = await this.database.user.create({
      data: {
        email: registerDto.email,
        passwordHash,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        nickname: registerDto.nickname,
        studentId: registerDto.studentId,
        faculty: registerDto.faculty,
      },
    });
    return userToResponseDto(user);
  }

  async findAll(): Promise<UserResponseDto[]> {
    const users = await this.database.user.findMany({
      orderBy: { createdAt: "desc" },
    });
    return users.map((user) => userToResponseDto(user));
  }

  async findOne(email: string): Promise<User | null> {
    return this.database.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.database.user.findUnique({
      where: { id },
    });
  }

  async findByIdOrThrow(id: string): Promise<User> {
    const user = await this.database.user.findUnique({
      where: { id },
    });
    if (!user) {
      throw new NotFoundException(`User not found`);
    }
    return user;
  }

  async findOneMetadata(email: string): Promise<UserResponseDto> {
    const user = await this.database.user.findUnique({
      where: { email },
    });
    if (!user) {
      throw new NotFoundException(`User ${email} not found`);
    }
    return userToResponseDto(user);
  }

  async findByIdMetadata(id: string): Promise<UserResponseDto> {
    const user = await this.findByIdOrThrow(id);
    return userToResponseDto(user);
  }

  async update(
    userId: string,
    updateUserDto: UpdateUserDto,
    currentUserId: string,
  ): Promise<UserResponseDto> {
    const existingUser = await this.database.user.findUnique({
      where: { id: userId },
    });
    if (!existingUser) {
      throw new NotFoundException(`User not found`);
    }

    const currentUser = await this.findByIdOrThrow(currentUserId);
    const isAdmin = currentUser.isAdmin;
    if (!isAdmin && currentUserId !== userId) {
      throw new ForbiddenException(
        "Admin rights required to update other users.",
      );
    }

    if (
      updateUserDto.nickname &&
      updateUserDto.nickname !== existingUser.nickname
    ) {
      const existingNickname = await this.database.user.findUnique({
        where: { nickname: updateUserDto.nickname },
      });
      if (existingNickname) {
        throw new ConflictException("Nickname is already taken");
      }
    }

    const user = await this.database.user.update({
      where: { id: userId },
      data: updateUserDto,
    });
    return userToResponseDto(user);
  }

  async remove(id: string): Promise<void> {
    const existingUser = await this.database.user.findUnique({
      where: { id },
    });
    if (!existingUser) {
      throw new NotFoundException(`User not found`);
    }
    await this.database.user.delete({
      where: { id },
    });
  }

  async verifyUser(id: string): Promise<UserResponseDto> {
    const user = await this.database.user.update({
      where: { id },
      data: { isVerified: true },
    });
    return userToResponseDto(user);
  }

  async setPassword(id: string, password: string): Promise<UserResponseDto> {
    const passwordHash = await hash(password, 10);
    const user = await this.database.user.update({
      where: { id },
      data: { passwordHash },
    });
    return userToResponseDto(user);
  }

  async setAdmin(id: string, isAdmin: boolean): Promise<UserResponseDto> {
    const user = await this.database.user.update({
      where: { id },
      data: { isAdmin },
    });
    return userToResponseDto(user);
  }

  async assignRoom(
    userId: string,
    roomId: string | null,
  ): Promise<UserResponseDto> {
    const user = await this.database.user.update({
      where: { id: userId },
      data: { roomId },
    });
    return userToResponseDto(user);
  }
}
