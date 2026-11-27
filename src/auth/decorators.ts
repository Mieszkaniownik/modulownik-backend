import type { ExecutionContext } from "@nestjs/common";
import { SetMetadata, createParamDecorator } from "@nestjs/common";

interface AuthUser {
  sub: string;
  email: string;
  isAdmin: boolean;
}

interface MappedUser {
  userId: string;
  email: string;
  isAdmin: boolean;
}

interface RequestWithUser extends Request {
  user: AuthUser;
}

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const CurrentUser = createParamDecorator(
  (data: keyof MappedUser | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) {
      return data ? null : null;
    }

    const mappedUser: MappedUser = {
      userId: user.sub,
      email: user.email,
      isAdmin: user.isAdmin,
    };

    if (data) {
      return mappedUser[data];
    }

    return mappedUser;
  },
);

export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | null => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    return request.user?.sub ?? null;
  },
);

export { CurrentUserId as UserId };
