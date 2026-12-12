import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { UserRole } from '@pawfect/shared';

export const IS_PUBLIC_KEY = 'isPublicRoute';
export const ROLES_KEY = 'allowedRoles';

export interface RequestUser {
  userId: string;
  phone: string;
  role: UserRole;
  branchId?: string | null;
}

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser => {
    const request = ctx.switchToHttp().getRequest<{ user: RequestUser }>();
    return request.user;
  },
);
