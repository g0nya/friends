import { SetMetadata } from '@nestjs/common';

export type AppRole = 'USER' | 'MODERATOR' | 'ADMIN';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
