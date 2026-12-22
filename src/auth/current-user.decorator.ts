import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export type AuthenticatedUser = { sub: string };

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest().user as AuthenticatedUser,
);