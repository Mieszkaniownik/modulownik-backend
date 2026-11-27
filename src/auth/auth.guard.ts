import { Observable } from "rxjs";

import {
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard as PassportAuthGuard } from "@nestjs/passport";

@Injectable()
export class AuthGuard extends PassportAuthGuard("jwt") {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>("isPublic", [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      const result = super.canActivate(context);
      return result instanceof Promise ? await result : Boolean(result);
    }

    const result = super.canActivate(context);
    return result instanceof Promise ? await result : Boolean(result);
  }

  handleRequest<T>(
    error: Error | null,
    user: T | false,
    _info: unknown,
    context: ExecutionContext,
  ) {
    const isPublic = this.reflector.getAllAndOverride<boolean>("isPublic", [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return user === false ? null : user;
    }

    if (error !== null || user === false) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new UnauthorizedException(error?.message ?? "Unauthorized");
    }
    return user;
  }
}

@Injectable()
export class OptionalJwtAuthGuard extends PassportAuthGuard("jwt") {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest<T>(_error: Error | null, user: T | false) {
    return user === false ? null : user;
  }
}

export { AuthGuard as JwtAuthGuard };
