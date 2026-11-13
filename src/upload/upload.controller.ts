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

import { Public } from "../auth/decorators";
import { JwtAuthGuard } from "../auth/guards";
import { UploadService } from "./upload.service";

@Controller("uploads")
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(FileInterceptor("file"))
  uploadSingle(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      return { error: "No file uploaded" };
    }
    return {
      filename: file.filename,
      url: this.uploadService.getFileUrl(file.filename),
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post("multiple")
  @UseInterceptors(FilesInterceptor("files", 10))
  uploadMultiple(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      return { error: "No files uploaded" };
    }
    return {
      files: this.uploadService.processUploadedFiles(files),
      count: files.length,
    };
  }

  @Public()
  @Get(":filename")
  getFile(@Param("filename") filename: string, @Res() res: Response) {
    const filePath = this.uploadService.getFilePath(filename);
    return res.sendFile(filePath);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":filename")
  deleteFile(@Param("filename") filename: string) {
    const deleted = this.uploadService.deleteFile(filename);
    return { deleted, filename };
  }
}
