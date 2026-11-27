import {
  ExecutionContext,
  SetMetadata,
  createParamDecorator,
} from "@nestjs/common";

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
  (data: keyof MappedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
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
  (_data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    return request.user?.sub ?? null;
  },
);

export { CurrentUserId as UserId };
