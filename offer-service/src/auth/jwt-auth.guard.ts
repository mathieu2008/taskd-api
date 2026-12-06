import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

type RequestLike = {
  headers: { authorization?: string; cookie?: string };
  user?: unknown;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly cookieName: string;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.cookieName = config.getOrThrow<string>("SESSION_COOKIE_NAME");
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestLike>();
    const token = this.fromBearer(request) ?? this.fromCookie(request);
    if (!token) throw new UnauthorizedException();
    try {
      request.user = await this.jwt.verifyAsync(token);
      return true;
    } catch {
<<<<<<< HEAD
  throw new UnauthorizedException();
}
=======
      throw new UnauthorizedException();
    }
  }

  // Swagger et outils : en-tête Authorization: Bearer ...
  private fromBearer(request: RequestLike): string | null {
    const header = request.headers.authorization;
    return header?.startsWith("Bearer ") ? header.slice(7) : null;
  }

  // Navigateur : cookie posé par identity-service
  private fromCookie(request: RequestLike): string | null {
    const raw = request.headers.cookie;
    if (!raw) return null;
    for (const part of raw.split(";")) {
      const separator = part.indexOf("=");
      if (separator === -1) continue;
      if (part.slice(0, separator).trim() === this.cookieName) {
        return decodeURIComponent(part.slice(separator + 1).trim());
      }
    }
    return null;
>>>>>>> origin/feature/front-link
  }
}