import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { PostsController } from "./posts.controller";
import { PostsService } from "./posts.service";

@Module({
  controllers: [PostsController],
  providers: [PostsService],
  imports: [DatabaseModule],
  exports: [PostsService],
})
export class PostsModule {}
