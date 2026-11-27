import type { NextFunction, Request, Response } from "express";

import { Injectable, Logger, NestMiddleware } from "@nestjs/common";

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger("HTTP");

  use(request: Request, response: Response, next: NextFunction): void {
    if (request.path === "/api/health") {
      next();
      return;
    }

    const startedAt = Date.now();
    const cloudflareIp = request.headers["cf-connecting-ip"];
    const forwardedFor = request.headers["x-forwarded-for"];
    const ip =
      (typeof cloudflareIp === "string" && cloudflareIp) ||
      (typeof forwardedFor === "string" && forwardedFor.split(",")[0].trim()) ||
      request.ip ||
      "-";

    response.on("finish", () => {
      this.logger.log(
        JSON.stringify({
          method: request.method,
          path: request.originalUrl,
          status: response.statusCode,
          ms: Date.now() - startedAt,
          ip,
          ua: request.headers["user-agent"] ?? "-",
        }),
      );
    });

    next();
  }
}
