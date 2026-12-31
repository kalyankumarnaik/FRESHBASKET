import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { RidersController } from './riders.controller';

describe('RidersController', () => {
  const mockPrisma = {
    rider: { findUnique: jest.fn(), update: jest.fn() },
    delivery: { findUnique: jest.fn(), update: jest.fn() },
    order: { update: jest.fn() },
    $transaction: jest.fn(),
  };
  const mockEvents = { emitOrderUpdated: jest.fn() };
  const riderUser = { id: 'u-rider', email: 'r@freshbasket.dev', fullName: 'Rider', role: UserRole.RIDER };

  let controller: RidersController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new RidersController(mockPrisma as never, mockEvents as never);
  });

  it('blocks GPS location updates when rider has not opted in', async () => {
    mockPrisma.rider.findUnique.mockResolvedValue({ id: 'r1', isOnline: true, locationOptIn: false });
    await expect(
      controller.updateLocation(riderUser, { latitude: 16.3, longitude: 80.4 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('accepts GPS location updates only when online and opted in', async () => {
    mockPrisma.rider.findUnique.mockResolvedValue({ id: 'r1', isOnline: true, locationOptIn: true });
    mockPrisma.rider.update.mockResolvedValue({ id: 'r1', lastLatitude: 16.3, lastLongitude: 80.4 });
    const res = await controller.updateLocation(riderUser, { latitude: 16.3, longitude: 80.4 });
    expect(res.lastLatitude).toBe(16.3);
  });

  it('rejects delivery completion with incorrect OTP', async () => {
    mockPrisma.delivery.findUnique.mockResolvedValue({
      id: 'd1',
      order: { deliveryOtp: '4821' },
    });
    await expect(
      controller.completeDelivery('d1', { otp: '0000' }, riderUser),
    ).rejects.toThrow(BadRequestException);
  });
});
