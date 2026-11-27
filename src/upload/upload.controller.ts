import type { Response } from "express";

import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";

import { CurrentUser } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { UploadService } from "./upload.service";

@Controller("uploads")
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadSingle(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { userId: string },
  ) {
    if (!file) {
      return { error: "No file uploaded" };
    }
    return this.uploadService.processFile(file, user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post("multiple")
  @UseInterceptors(FilesInterceptor("files", 10))
  async uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: { userId: string },
  ) {
    if (!files || files.length === 0) {
      return { error: "No files uploaded" };
    }
    const results: Array<{
      filename: string;
      url: string;
      originalName: string;
      size: number;
      mimetype: string;
    }> = [];
    for (const file of files) {
      results.push(await this.uploadService.processFile(file, user.userId));
    }
    return { files: results, count: results.length };
  }

  @Get(":filename")
  getFile(@Param("filename") filename: string, @Res() res: Response) {
    const filePath = this.uploadService.getFilePath(filename);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
    res.setHeader("Content-Disposition", "inline");
    res.type("image/webp");
    return res.sendFile(filePath);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":filename")
  async deleteFile(
    @Param("filename") filename: string,
    @CurrentUser() user: { userId: string },
  ) {
    const deleted = await this.uploadService.deleteFile(filename, user.userId);
    return { deleted, filename };
  }
}
