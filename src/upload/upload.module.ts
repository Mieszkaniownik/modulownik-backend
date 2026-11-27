import { diskStorage } from "multer";
import { join } from "node:path";
import { v4 as uuidv4 } from "uuid";

import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";

import { UploadController } from "./upload.controller";
import { UploadService } from "./upload.service";

const tmpDir = join(process.cwd(), "uploads", "tmp");

@Module({
  imports: [
    MulterModule.register({
      storage: diskStorage({
        destination: tmpDir,
        filename: (_request, file, callback) => {
          callback(null, `${uuidv4()}-${file.originalname}`);
        },
      }),
      fileFilter: (_request, file, callback) => {
        if (file.mimetype.startsWith("image/")) {
          callback(null, true);
        } else {
          callback(new Error("Only image files are allowed"), false);
        }
      },
      limits: {
        fileSize: 8 * 1024 * 1024, // 8MB pre-sanitization cap
      },
    }),
  ],
  controllers: [UploadController],
  providers: [UploadService],
  exports: [UploadService],
})
export class UploadModule {}
