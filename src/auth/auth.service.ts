import { TokenPurpose } from "@prisma/client";
import { compare } from "bcrypt";
import { createHash, randomBytes } from "node:crypto";

import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

import { DatabaseService } from "../database/database.service";
import { MailService } from "../mail/mail.service";
import { RegisterDto } from "../user/dto/register.dto";
import { UserResponseDto } from "../user/dto/user-response.dto";
import { UserService } from "../user/user.service";
import { ResponseDto } from "./dto/response.dto";

interface JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
}

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;
const DEFAULT_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const DUMMY_PASSWORD_HASH =
  "$2b$10$abcdefghijklmnopqrstuuK3vXfQ8mWm0y3dY1m6e1o5s9bQ2c7aK";

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly database: DatabaseService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  private generateToken(
    userId: string,
    email: string,
    isAdmin: boolean,
  ): string {
    const payload: JwtPayload = { sub: userId, email, isAdmin };
    return this.jwtService.sign(payload);
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private async createAuthToken(
    userId: string,
    purpose: TokenPurpose,
    ttlMs: number,
  ): Promise<string> {
    const token = randomBytes(32).toString("hex");
    await this.database.authToken.create({
      data: {
        tokenHash: this.hashToken(token),
        purpose,
        userId,
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });
    return token;
  }

  private appUrl(): string {
    return this.configService.get<string>("APP_URL") ?? "http://localhost:5173";
  }

  private refreshTtlMs(): number {
    const days = Number(
      this.configService.get<string>("REFRESH_TOKEN_TTL_DAYS") ?? "30",
    );
    return Number.isFinite(days) && days > 0
      ? days * 24 * 60 * 60 * 1000
      : DEFAULT_REFRESH_TTL_MS;
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    isAdmin: boolean;
  }): Promise<ResponseDto> {
    const token = this.generateToken(user.id, user.email, user.isAdmin);
    const refreshToken = await this.createAuthToken(
      user.id,
      TokenPurpose.REFRESH,
      this.refreshTtlMs(),
    );
    return { token, refreshToken };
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
      await compare(password, DUMMY_PASSWORD_HASH).catch(() => false);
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

    if (!user.isVerified) {
      throw new UnauthorizedException(
        "Email not verified. Check your inbox for a verification link.",
      );
    }

    if (user.isBanned) {
      throw new UnauthorizedException(
        "This account has been suspended. Contact the moderators.",
      );
    }

    return this.issueTokens(user);
  }

  async signUp(registerDto: RegisterDto): Promise<{ message: string }> {
    const message =
      "Account created. Check your inbox to verify your email address.";
    const existing = await this.userService.findOne(registerDto.email);
    if (existing) {
      await this.mailService.sendAccountExistsEmail(
        existing.email,
        `${this.appUrl()}/login`,
      );
      return { message };
    }

    const user = await this.userService.create(registerDto);

    const token = await this.createAuthToken(
      user.id,
      TokenPurpose.EMAIL_VERIFICATION,
      VERIFICATION_TTL_MS,
    );
    const link = `${this.appUrl()}/verify-email?token=${token}`;
    await this.mailService.sendVerificationEmail(user.email, link);

    return { message };
  }

  async verifyEmail(token: string): Promise<ResponseDto> {
    const authToken = await this.database.authToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
    });
    if (
      !authToken ||
      authToken.purpose !== TokenPurpose.EMAIL_VERIFICATION ||
      authToken.usedAt !== null ||
      authToken.expiresAt < new Date()
    ) {
      throw new BadRequestException("Invalid or expired verification token");
    }

    const user = await this.userService.verifyUser(authToken.userId);
    await this.database.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    });

    return this.issueTokens(user);
  }

  async resendVerification(email: string): Promise<{ message: string }> {
    const user = await this.userService.findOne(email);
    if (!user) {
      return { message: "If the email exists, a verification link was sent." };
    }
    if (user.isVerified) {
      return { message: "Email already verified." };
    }

    const token = await this.createAuthToken(
      user.id,
      TokenPurpose.EMAIL_VERIFICATION,
      VERIFICATION_TTL_MS,
    );
    const link = `${this.appUrl()}/verify-email?token=${token}`;
    await this.mailService.sendVerificationEmail(user.email, link);

    return { message: "If the email exists, a verification link was sent." };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userService.findOne(email);
    if (!user) {
      return { message: "If the email exists, a reset link was sent." };
    }

    const token = await this.createAuthToken(
      user.id,
      TokenPurpose.PASSWORD_RESET,
      RESET_TTL_MS,
    );
    const link = `${this.appUrl()}/reset-password?token=${token}`;
    await this.mailService.sendPasswordResetEmail(user.email, link);

    return { message: "If the email exists, a reset link was sent." };
  }

  async resetPassword(
    token: string,
    password: string,
  ): Promise<{ message: string }> {
    const authToken = await this.database.authToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
    });
    if (
      !authToken ||
      authToken.purpose !== TokenPurpose.PASSWORD_RESET ||
      authToken.usedAt !== null ||
      authToken.expiresAt < new Date()
    ) {
      throw new BadRequestException("Invalid or expired reset token");
    }

    await this.userService.setPassword(authToken.userId, password);
    await this.database.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    });
    await this.database.authToken.updateMany({
      where: {
        userId: authToken.userId,
        purpose: TokenPurpose.REFRESH,
        usedAt: null,
      },
      data: { usedAt: new Date() },
    });

    return { message: "Password has been reset. You can now log in." };
  }

  async refresh(refreshToken: string): Promise<ResponseDto> {
    const authToken = await this.database.authToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (
      !authToken ||
      authToken.purpose !== TokenPurpose.REFRESH ||
      authToken.usedAt !== null ||
      authToken.expiresAt < new Date()
    ) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const user = await this.userService.findById(authToken.userId);
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    if (user.isBanned) {
      throw new UnauthorizedException("Account suspended");
    }

    await this.database.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    });

    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<{ success: boolean }> {
    const authToken = await this.database.authToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (authToken && authToken.purpose === TokenPurpose.REFRESH) {
      await this.database.authToken.update({
        where: { id: authToken.id },
        data: { usedAt: authToken.usedAt ?? new Date() },
      });
    }
    return { success: true };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    return this.userService.findByIdMetadata(userId);
  }
}
