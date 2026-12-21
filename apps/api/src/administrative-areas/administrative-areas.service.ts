import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdministrativeAreasService {
  constructor(private readonly prisma: PrismaService) {}

  async getProvinces(): Promise<string[]> {
    const rows = await this.prisma.administrativeArea.findMany({
      distinct: ['province'],
      select: { province: true },
      orderBy: { province: 'asc' },
    });
    return rows.map((row) => row.province);
  }

  async getDistricts(province: string): Promise<string[]> {
    const rows = await this.prisma.administrativeArea.findMany({
      where: { province: province.trim() },
      distinct: ['district'],
      select: { district: true },
      orderBy: { district: 'asc' },
    });
    return rows.map((row) => row.district);
  }

  async getCommunes(
    province: string,
    district: string,
  ): Promise<Array<{ id: string; commune: string }>> {
    return this.prisma.administrativeArea.findMany({
      where: {
        province: province.trim(),
        district: district.trim(),
      },
      select: {
        id: true,
        commune: true,
      },
      orderBy: { commune: 'asc' },
    });
  }
}
