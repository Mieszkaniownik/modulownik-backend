import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";

import { AppService } from "./app.service";
import { Public } from "./auth/decorators";
import { DatabaseService } from "./database/database.service";

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly database: DatabaseService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Public()
  @Get("health")
  async health(): Promise<{
    status: string;
    db: string;
    timestamp: string;
  }> {
    try {
      await this.database.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Database unavailable");
    }
    return {
      status: "ok",
      db: "up",
      timestamp: new Date().toISOString(),
    };
  }
}
