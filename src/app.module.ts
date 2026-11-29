import {
  MiddlewareConsumer,
  Module,
  NestModule,
  ValidationPipe,
} from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD, APP_PIPE } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";

import { AdminModule } from "./admin/admin.module";
import { AlertsModule } from "./alerts/alerts.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { BlocksModule } from "./blocks/blocks.module";
import { ChatModule } from "./chat/chat.module";
import { ChoresModule } from "./chores/chores.module";
import { RequestLoggerMiddleware } from "./common/request-logger.middleware";
import { ThrottlerBehindProxyGuard } from "./common/throttler-behind-proxy.guard";
import { DatabaseModule } from "./database/database.module";
import { EventsModule } from "./events/events.module";
import { FinanceModule } from "./finance/finance.module";
import { FoodSharingModule } from "./food-sharing/food-sharing.module";
import { GroupsModule } from "./groups/groups.module";
import { InvoiceModule } from "./invoice/invoice.module";
import { IssuesModule } from "./issues/issues.module";
import { LeaderboardModule } from "./leaderboard/leaderboard.module";
import { LocationsModule } from "./locations/locations.module";
import { MailModule } from "./mail/mail.module";
import { MaintenanceModule } from "./maintenance/maintenance.module";
import { MarketplaceModule } from "./marketplace/marketplace.module";
import { MembershipModule } from "./membership/membership.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PostsModule } from "./posts/posts.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { ServicesModule } from "./services/services.module";
import { ShoppingModule } from "./shopping/shopping.module";
import { UploadModule } from "./upload/upload.module";
import { UserModule } from "./user/user.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
    }),
    ThrottlerModule.forRoot([
      {
        name: "default",
        ttl: 60_000,
        limit: 100,
      },
    ]),
    ScheduleModule.forRoot(),
    DatabaseModule,
    MailModule,
    MembershipModule,
    MaintenanceModule,
    AdminModule,
    BlocksModule,
    UserModule,
    AuthModule,
    LocationsModule,
    PostsModule,
    EventsModule,
    MarketplaceModule,
    ChatModule,
    LeaderboardModule,
    ChoresModule,
    ShoppingModule,
    FinanceModule,
    InvoiceModule,
    UploadModule,
    ServicesModule,
    FoodSharingModule,
    IssuesModule,
    ReviewsModule,
    GroupsModule,
    AlertsModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerBehindProxyGuard,
    },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
      }),
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware).forRoutes("*");
  }
}
