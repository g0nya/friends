import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface RequestUser {
  id: string;
  email: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  emailVerified: boolean;
}

export const CurrentUser = createParamDecorator(
  (data: keyof RequestUser | undefined, ctx: ExecutionContext): RequestUser | unknown => {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as RequestUser;
    return data ? user?.[data] : user;
  },
);
