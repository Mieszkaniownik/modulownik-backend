import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";

@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected getTracker(
    request: Record<string, unknown> & {
      headers: Record<string, unknown>;
      ip?: string;
    },
  ): Promise<string> {
    const cfIp = request.headers["cf-connecting-ip"];
    if (typeof cfIp === "string" && cfIp.length > 0) {
      return Promise.resolve(cfIp);
    }
    const xff = request.headers["x-forwarded-for"];
    if (typeof xff === "string" && xff.length > 0) {
      return Promise.resolve(xff.split(",")[0].trim());
    }
    return Promise.resolve(request.ip ?? "unknown");
  }
}
