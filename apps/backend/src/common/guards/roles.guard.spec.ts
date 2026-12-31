import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { RolesGuard } from './roles.guard';

function mockContext(user?: { role: UserRole }): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no roles metadata is defined', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(mockContext({ role: UserRole.CUSTOMER }))).toBe(true);
  });

  it('allows SUPER_ADMIN across protected routes', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([UserRole.WAREHOUSE_MANAGER]) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(mockContext({ role: UserRole.SUPER_ADMIN }))).toBe(true);
  });

  it('rejects CUSTOMER from admin-only endpoints', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([UserRole.ADMIN]) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(mockContext({ role: UserRole.CUSTOMER }))).toThrow(
      ForbiddenException,
    );
  });

  it('rejects unauthenticated requests on role-protected endpoints', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([UserRole.RIDER]) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(mockContext(undefined))).toThrow(ForbiddenException);
  });
});
