import { existsSync, mkdirSync, unlinkSync } from "fs";
import { join } from "path";

import { Injectable, NotFoundException } from "@nestjs/common";

@Injectable()
export class UploadService {
  private readonly uploadDir = join(process.cwd(), "uploads");

  constructor() {
    // Ensure uploads directory exists
    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  getFilePath(filename: string): string {
    const filePath = join(this.uploadDir, filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException("File not found");
    }
    return filePath;
  }

  getFileUrl(filename: string): string {
    return `/api/uploads/${filename}`;
  }

  deleteFile(filename: string): boolean {
    try {
      const filePath = join(this.uploadDir, filename);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  }

  processUploadedFiles(
    files: Express.Multer.File[],
  ): { filename: string; url: string }[] {
    return files.map((file) => ({
      filename: file.filename,
      url: this.getFileUrl(file.filename),
    }));
  }
}
