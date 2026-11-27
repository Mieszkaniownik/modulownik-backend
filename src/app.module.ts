import { Module, ValidationPipe } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_PIPE } from "@nestjs/core";

import { AlertsModule } from "./alerts/alerts.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { ChatModule } from "./chat/chat.module";
import { ChoresModule } from "./chores/chores.module";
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
import { MarketplaceModule } from "./marketplace/marketplace.module";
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
    DatabaseModule,
    MailModule,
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
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    },
  ],
})
export class AppModule {}
