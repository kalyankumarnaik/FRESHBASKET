import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import * as crypto from 'crypto';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

/**
 * Resolves the active JWT access signing secret from config, using an
 * ephemeral in-memory key in non-production environments when unset.
 */
function resolveAccessSecret(config: ConfigService): string {
  const configured = config.get<string>('JWT_ACCESS_SECRET');
  if (configured && !configured.includes('CHANGE_ME')) {
    return configured;
  }
  if (config.get<string>('NODE_ENV') === 'production') {
    throw new Error('JWT_ACCESS_SECRET must be configured in production');
  }
  const store = globalThis as unknown as Record<string, string>;
  if (!store.__fb_ephemeral_JWT_ACCESS_SECRET) {
    store.__fb_ephemeral_JWT_ACCESS_SECRET = crypto.randomBytes(48).toString('hex');
  }
  return store.__fb_ephemeral_JWT_ACCESS_SECRET;
}

/** Passport JWT strategy supporting bearer headers and httpOnly access cookies. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req) => req?.cookies?.fb_access_token ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: resolveAccessSecret(config),
    });
  }

  /** Re-validates the user record on every request to honour account deactivation immediately. */
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or not found');
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };
  }
}
