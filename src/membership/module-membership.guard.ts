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

function extractModuleId(req: AuthedRequest): string | undefined {
  if (req.params.moduleId) {
    return req.params.moduleId;
  }
  if (req.query.moduleId) {
    return req.query.moduleId;
  }
  if (typeof req.body?.moduleId === "string") {
    return req.body.moduleId;
  }
  return undefined;
}

@Injectable()
export class ModuleMembershipGuard implements CanActivate {
  constructor(private readonly membership: MembershipService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const userId = req.user?.sub;
    if (!userId) {
      throw new ForbiddenException("Authentication required");
    }

    const moduleId = extractModuleId(req);
    if (!moduleId) {
      return true;
    }

    await this.membership.assertModuleMember(userId, moduleId);
    return true;
  }
}
