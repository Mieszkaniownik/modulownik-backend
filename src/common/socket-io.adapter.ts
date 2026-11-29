import type { IncomingMessage } from "node:http";
import type { ServerOptions } from "socket.io";

import type { INestApplicationContext } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import { IoAdapter } from "@nestjs/platform-socket.io";

function parseOrigins(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export class SocketIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions): unknown {
    const corsOrigins =
      parseOrigins(this.configService.get<string>("CORS_ORIGIN")).length > 0
        ? parseOrigins(this.configService.get<string>("CORS_ORIGIN"))
        : parseOrigins(this.configService.get<string>("FRONTEND_URL"));

    const origin =
      corsOrigins.length > 0 ? corsOrigins : ["http://localhost:5173"];

    const jwtService = this.jwtService;

    return super.createIOServer(port, {
      ...options,
      cors: { origin, credentials: true },
      allowRequest: (
        req: IncomingMessage,
        callback: (err: string | null, success: boolean) => void,
      ) => {
        const token = extractToken(req.url);
        if (!token) {
          callback("Unauthorized", false);
          return;
        }
        try {
          jwtService.verify(token);
        } catch {
          callback("Unauthorized", false);
          return;
        }
        callback(null, true);
      },
    });
  }
}

function extractToken(url: string | undefined): string | undefined {
  if (!url) {
    return undefined;
  }
  const queryIndex = url.indexOf("?");
  if (queryIndex === -1) {
    return undefined;
  }
  const searchParams = new URLSearchParams(url.slice(queryIndex + 1));
  return searchParams.get("token") ?? undefined;
}
