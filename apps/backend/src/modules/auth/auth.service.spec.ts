import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const mockPrisma: Record<string, any> = {
    user: { findUnique: jest.fn(), create: jest.fn() },
    city: { findFirst: jest.fn() },
    refreshToken: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  };
  const mockJwt = { signAsync: jest.fn().mockResolvedValue('signed-token') } as unknown as JwtService;
  const mockConfig = { get: jest.fn(() => 'test-secret') } as unknown as ConfigService;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(mockPrisma as never, mockJwt, mockConfig);
  });

  it('rejects registration when email already exists', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'dup@freshbasket.dev' });
    await expect(
      service.register({
        fullName: 'Duplicate User',
        email: 'dup@freshbasket.dev',
        password: 'Password1',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects login with invalid password', async () => {
    const hash = await bcrypt.hash('CorrectPass1', 4);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'user@freshbasket.dev',
      passwordHash: hash,
      isActive: true,
    });
    await expect(
      service.login({ email: 'user@freshbasket.dev', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects revoked or expired refresh tokens', async () => {
    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 10000),
      user: { isActive: true },
    });
    await expect(service.refresh('revoked-raw-token')).rejects.toThrow(UnauthorizedException);
  });
});
