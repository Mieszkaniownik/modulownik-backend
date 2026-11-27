import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";

const MAX_UPLOADS_PER_USER = 200;
const MAX_BYTES_PER_USER = 100 * 1024 * 1024; // 100 MB
const MAX_TOTAL_BYTES = 1024 * 1024 * 1024; // 1 GB global quota

export interface ProcessedUpload {
  filename: string;
  url: string;
  originalName: string;
  size: number;
  mimetype: string;
}

@Injectable()
export class UploadService {
  private readonly uploadDir = join(process.cwd(), "uploads");
  private readonly tmpDir = join(this.uploadDir, "tmp");

  constructor(private readonly db: DatabaseService) {
    for (const dir of [this.uploadDir, this.tmpDir]) {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    }
  }

  getFilePath(filename: string): string {
    const safeName = join(this.uploadDir, filename);
    if (!safeName.startsWith(this.uploadDir) || !existsSync(safeName)) {
      throw new NotFoundException("File not found");
    }
    return safeName;
  }

  getFileUrl(filename: string): string {
    return `/api/uploads/${filename}`;
  }

  async processFile(
    file: Express.Multer.File,
    userId: string,
  ): Promise<ProcessedUpload> {
    const temporaryPath = file.path;

    let metadata: sharp.Metadata;
    try {
      metadata = await sharp(temporaryPath).metadata();
    } catch {
      this.safeUnlink(temporaryPath);
      throw new BadRequestException("File is not a valid image");
    }

    const allowedFormats = new Set(["jpeg", "png", "webp", "gif", "avif"]);
    if (!metadata.format || !allowedFormats.has(metadata.format)) {
      this.safeUnlink(temporaryPath);
      throw new BadRequestException("Unsupported image format");
    }

    await this.enforceQuota(userId);

    const outputName = `${uuidv4()}.webp`;
    const outputPath = join(this.uploadDir, outputName);

    try {
      await sharp(temporaryPath)
        .rotate()
        .resize({
          width: 2000,
          height: 2000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toFile(outputPath);
    } catch {
      this.safeUnlink(temporaryPath);
      throw new BadRequestException("Could not process image");
    }

    this.safeUnlink(temporaryPath);

    const size = statSync(outputPath).size;
    await this.db.upload.create({
      data: {
        filename: outputName,
        originalName: file.originalname,
        mimeType: "image/webp",
        size,
        userId,
      },
    });

    return {
      filename: outputName,
      url: this.getFileUrl(outputName),
      originalName: file.originalname,
      size,
      mimetype: "image/webp",
    };
  }

  async deleteFile(filename: string, userId: string): Promise<boolean> {
    const upload = await this.db.upload.findUnique({ where: { filename } });
    if (!upload) {
      throw new NotFoundException("File not found");
    }
    const isAdmin = await this.db.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true },
    });
    if (upload.userId !== userId && !isAdmin?.isAdmin) {
      throw new ForbiddenException("You cannot delete another user's file");
    }

    this.safeUnlink(join(this.uploadDir, filename));
    await this.db.upload.delete({ where: { id: upload.id } });
    return true;
  }

  async deleteAllForUser(userId: string): Promise<number> {
    const uploads = await this.db.upload.findMany({
      where: { userId },
      select: { id: true, filename: true },
    });
    for (const upload of uploads) {
      this.safeUnlink(join(this.uploadDir, upload.filename));
    }
    await this.db.upload.deleteMany({ where: { userId } });
    return uploads.length;
  }

  async cleanupOrphans(): Promise<{
    deletedFiles: number;
    deletedRecords: number;
  }> {
    const records = await this.db.upload.findMany({
      select: { id: true, filename: true },
    });
    const known = new Set(records.map((record) => record.filename));

    let deletedFiles = 0;
    if (existsSync(this.uploadDir)) {
      for (const entry of readdirSync(this.uploadDir)) {
        if (entry === "tmp") {
          continue;
        }
        const fullPath = join(this.uploadDir, entry);
        if (statSync(fullPath).isDirectory() || known.has(entry)) {
          continue;
        }
        this.safeUnlink(fullPath);
        deletedFiles += 1;
      }
    }

    const missing = records.filter(
      (record) => !existsSync(join(this.uploadDir, record.filename)),
    );
    if (missing.length > 0) {
      await this.db.upload.deleteMany({
        where: { id: { in: missing.map((record) => record.id) } },
      });
    }

    return { deletedFiles, deletedRecords: missing.length };
  }

  private async enforceQuota(userId: string): Promise<void> {
    const userUploads = await this.db.upload.findMany({
      where: { userId },
      select: { size: true },
    });

    if (userUploads.length >= MAX_UPLOADS_PER_USER) {
      throw new BadRequestException("Upload limit reached");
    }

    const userBytes = userUploads.reduce((sum, u) => sum + u.size, 0);
    if (userBytes >= MAX_BYTES_PER_USER) {
      throw new BadRequestException("Upload storage quota reached");
    }

    const totalBytes = this.dirSize(this.uploadDir);
    if (totalBytes >= MAX_TOTAL_BYTES) {
      throw new BadRequestException("Server storage is full");
    }
  }

  private dirSize(dir: string): number {
    if (!existsSync(dir)) {
      return 0;
    }
    return statSync(dir).size;
  }

  private safeUnlink(path: string): void {
    try {
      if (existsSync(path)) {
        unlinkSync(path);
      }
    } catch {
    }
  }
}
