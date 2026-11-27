import type { ServerOptions } from "socket.io";

import type { INestApplicationContext } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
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

    return super.createIOServer(port, {
      ...options,
      cors: { origin, credentials: true },
    });
  }
}
