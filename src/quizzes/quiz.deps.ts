/* eslint-disable @typescript-eslint/no-explicit-any */
// SEUL FICHIER À ADAPTER : les chemins et noms de ton projet
export { PG_POOL } from '../database/database.module';
export { JwtAuthGuard } from '../auth/jwt-auth.guard';
export { CurrentUser } from '../auth/current-user.decorator';

// Mets ici le module qui fournit JwtService / JwtAuthGuard (ex. [AuthModule])
export const AUTH_IMPORTS: any[] = [];

export type AuthUser = { id?: string; sub?: string };
export const userId = (user: AuthUser): string => (user.id ?? user.sub)!;
