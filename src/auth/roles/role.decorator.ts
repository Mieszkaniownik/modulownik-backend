import { SetMetadata } from "@nestjs/common";

export const ADMIN_KEY = "requiresAdmin";
export const RequireAdmin = () => SetMetadata(ADMIN_KEY, true);
