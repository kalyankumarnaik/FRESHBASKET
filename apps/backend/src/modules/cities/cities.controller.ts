import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Cities & Serviceability')
@Controller('cities')
export class CitiesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async listCities() {
    const cities = await this.prisma.city.findMany({
      where: { isActive: true },
      include: {
        warehouses: { where: { isActive: true }, select: { id: true, code: true, name: true, pincode: true } },
        deliveryZones: { where: { isServiceable: true }, select: { id: true, name: true, pincode: true } },
      },
      orderBy: { name: 'asc' },
    });
    return cities.map((c) => ({
      ...c,
      minOrderValue: Number(c.minOrderValue),
      baseDeliveryFee: Number(c.baseDeliveryFee),
      freeDeliveryAbove: Number(c.freeDeliveryAbove),
      taxRatePercent: Number(c.taxRatePercent),
    }));
  }

  @Public()
  @Get('serviceability')
  async checkServiceability(@Query('pincode') pincode: string) {
    if (!pincode || !/^\d{6}$/.test(pincode)) {
      return { serviceable: false, reason: 'Please enter a valid 6-digit pincode.' };
    }
    const zone = await this.prisma.deliveryZone.findFirst({
      where: { pincode, isServiceable: true },
      include: { city: true, warehouse: true },
    });
    if (!zone || !zone.city.isActive) {
      return {
        serviceable: false,
        pincode,
        reason: 'We are expanding soon! Currently serving Guntur and Vijayawada zones.',
      };
    }
    return {
      serviceable: true,
      pincode,
      zoneName: zone.name,
      city: {
        id: zone.city.id,
        name: zone.city.name,
        slug: zone.city.slug,
        estimatedMinMinutes: zone.city.estimatedMinMinutes,
        estimatedMaxMinutes: zone.city.estimatedMaxMinutes,
        minOrderValue: Number(zone.city.minOrderValue),
        baseDeliveryFee: Number(zone.city.baseDeliveryFee),
        freeDeliveryAbove: Number(zone.city.freeDeliveryAbove),
      },
      warehouse: zone.warehouse
        ? { id: zone.warehouse.id, code: zone.warehouse.code, name: zone.warehouse.name }
        : null,
    };
  }

  @Public()
  @Get(':slug/zones')
  async getCityZones(@Param('slug') slug: string) {
    const city = await this.prisma.city.findUnique({
      where: { slug },
      include: { deliveryZones: true, warehouses: true },
    });
    return city;
  }
}
