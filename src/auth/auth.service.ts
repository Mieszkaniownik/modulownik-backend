import { compare } from "bcrypt";

import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { RegisterDto } from "../user/dto/register.dto";
import { UserResponseDto } from "../user/dto/user-response.dto";
import { UserService } from "../user/user.service";
import { ResponseDto } from "./dto/response.dto";

interface JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  private generateToken(
    userId: string,
    email: string,
    isAdmin: boolean,
  ): string {
    const payload: JwtPayload = { sub: userId, email, isAdmin };
    return this.jwtService.sign(payload);
  }

  async validateToken(payload: JwtPayload): Promise<UserResponseDto> {
    try {
      const user = await this.userService.findByIdMetadata(payload.sub);
      return user;
    } catch {
      throw new UnauthorizedException("Invalid token: user not found");
    }
  }

  async signIn(email: string, password: string): Promise<ResponseDto> {
    const user = await this.userService.findOne(email);
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    let passwordMatches: boolean;
    try {
      passwordMatches = await compare(password, user.passwordHash);
    } catch {
      passwordMatches = false;
    }

    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const token = this.generateToken(user.id, user.email, user.isAdmin);
    return { token };
  }

  async signUp(registerDto: RegisterDto): Promise<ResponseDto> {
    const user = await this.userService.create(registerDto);
    const token = this.generateToken(user.id, user.email, user.isAdmin);
    return { token };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    return this.userService.findByIdMetadata(userId);
  }
}
