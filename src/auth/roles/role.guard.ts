import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { ADMIN_KEY } from "./role.decorator";

interface AuthUser {
  sub: string;
  email: string;
  isAdmin: boolean;
}

interface UserRequest extends Request {
  user: AuthUser;
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiresAdmin = this.reflector.getAllAndOverride<boolean>(ADMIN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiresAdmin) {
      return true;
    }

    const request = context.switchToHttp().getRequest<UserRequest>();
    if (!request.user.isAdmin) {
      throw new ForbiddenException("Admin access required");
    }
    return true;
  }
}
