import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { Public } from '../../common/decorators/roles.decorator';

@Controller({ path: 'cities', version: '1' })
export class CitiesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  list(@Query('q') q?: string) {
    return this.prisma.city.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : {},
      orderBy: { name: 'asc' },
      take: 200,
      select: { id: true, name: true, region: true, countryCode: true },
    });
  }
}
