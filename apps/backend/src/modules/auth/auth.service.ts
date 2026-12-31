import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Handles customer and staff authentication, bcrypt password verification,
 * and SHA-256 hashed refresh-token rotation stored in PostgreSQL.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Resolves a required JWT signing secret from environment configuration. */
  private getRequiredSecret(envKey: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET'): string {
    const value = this.config.get<string>(envKey);
    if (!value || value.includes('CHANGE_ME')) {
      if (this.config.get<string>('NODE_ENV') === 'production') {
        throw new Error(`${envKey} must be configured in production`);
      }
      // Ephemeral process-local secret prevents static secret leakage in source code
      const ephemeralKey = `__fb_ephemeral_${envKey}`;
      const store = globalThis as unknown as Record<string, string>;
      if (!store[ephemeralKey]) {
        store[ephemeralKey] = crypto.randomBytes(48).toString('hex');
      }
      return store[ephemeralKey];
    }
    return value;
  }

  /** Computes a deterministic SHA-256 digest before persisting refresh tokens. */
  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  /** Issues a short-lived access token and persists a rotated refresh token record. */
  private async issueTokens(user: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
  }) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessSecret = this.getRequiredSecret('JWT_ACCESS_SECRET');
    const refreshSecret = this.getRequiredSecret('JWT_REFRESH_SECRET');

    const accessToken = await this.jwt.signAsync(payload, {
      secret: accessSecret,
      expiresIn: '15m',
    });

    const refreshToken = await this.jwt.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: '7d',
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(refreshToken),
        userId: user.id,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  }

  async register(input: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) {
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    if (input.phone) {
      const existingPhone = await this.prisma.user.findUnique({ where: { phone: input.phone } });
      if (existingPhone) {
        throw new ConflictException('This mobile number is already registered');
      }
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const defaultCity = await this.prisma.city.findFirst({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });

    const user = await this.prisma.user.create({
      data: {
        fullName: input.fullName,
        email,
        phone: input.phone || null,
        passwordHash,
        role: UserRole.CUSTOMER,
        customerProfile: {
          create: {
            preferredCityId: defaultCity?.id,
          },
        },
        cart: { create: {} },
      },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        avatarUrl: true,
        isActive: true,
      },
    });

    const tokens = await this.issueTokens(user);
    return { user, tokens };
  }

  async login(input: { email: string; password: string }) {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.issueTokens(user);
    const { passwordHash: _pw, ...safeUser } = user;
    return { user: safeUser, tokens };
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token required');
    }
    const tokenHash = this.hashToken(refreshToken);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            fullName: true,
            role: true,
            avatarUrl: true,
            isActive: true,
          },
        },
      },
    });

    if (!record || record.revokedAt || record.expiresAt < new Date() || !record.user.isActive) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokens(record.user);
    return { user: record.user, tokens };
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
        customerProfile: true,
        riderProfile: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }
}
