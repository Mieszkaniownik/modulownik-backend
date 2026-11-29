import helmet from "helmet";

import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";

import { AppModule } from "./app.module";
import { SocketIoAdapter } from "./common/socket-io.adapter";

function parseOrigins(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  if (configService.get<string>("NODE_ENV") === "production") {
    const secret = configService.get<string>("JWT_SECRET");
    if (!secret || secret.length < 32) {
      throw new Error(
        "JWT_SECRET must be set to a strong value (>= 32 chars) in production",
      );
    }
  }

  app.useWebSocketAdapter(
    new SocketIoAdapter(app, configService, app.get(JwtService)),
  );

  app.use(helmet());

  (
    app.getHttpAdapter().getInstance() as {
      set: (key: string, value: unknown) => void;
    }
  ).set("trust proxy", 1);

  const corsOrigins =
    parseOrigins(configService.get<string>("CORS_ORIGIN")).length > 0
      ? parseOrigins(configService.get<string>("CORS_ORIGIN"))
      : parseOrigins(configService.get<string>("FRONTEND_URL"));

  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : ["http://localhost:5173"],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
      forbidUnknownValues: true,
    }),
  );

  app.setGlobalPrefix("api");

  const port = configService.get<number>("PORT") ?? 3000;
  await app.listen(port);

  // eslint-disable-next-line no-console
  console.log(`Modułownik API running on http://localhost:${String(port)}/api`);
}

void bootstrap();
