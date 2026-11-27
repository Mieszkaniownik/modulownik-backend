import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";

import { MembershipService } from "./membership.service";

interface AuthedRequest {
  user: { sub: string };
  params: Record<string, string>;
  query: Record<string, string>;
  body?: Record<string, unknown>;
}

function extractModuleId(request: AuthedRequest): string | undefined {
  if (request.params.moduleId) {
    return request.params.moduleId;
  }
  if (request.query.moduleId) {
    return request.query.moduleId;
  }
  if (typeof request.body?.moduleId === "string") {
    return request.body.moduleId;
  }
  return undefined;
}

@Injectable()
export class ModuleMembershipGuard implements CanActivate {
  constructor(private readonly membership: MembershipService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const userId = request.user?.sub;
    if (!userId) {
      throw new ForbiddenException("Authentication required");
    }

    const moduleId = extractModuleId(request);
    if (!moduleId) {
      return true;
    }

    await this.membership.assertModuleMember(userId, moduleId);
    return true;
  }
}
