import {
  BadRequestException,
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { AdministrativeAreasService } from './administrative-areas.service';

@SkipThrottle()
@Controller('administrative-areas')
export class AdministrativeAreasController {
  constructor(
    private readonly administrativeAreasService: AdministrativeAreasService,
  ) {}

  @Get('provinces')
  async getProvinces(): Promise<{ provinces: string[] }> {
    const provinces = await this.administrativeAreasService.getProvinces();
    return { provinces };
  }

  @Get('districts')
  async getDistricts(
    @Query('province') province?: string,
  ): Promise<{ districts: string[] }> {
    if (!province || province.trim().length === 0) {
      throw new BadRequestException('province query parameter is required');
    }
    const districts =
      await this.administrativeAreasService.getDistricts(province);
    return { districts };
  }

  @Get('communes')
  async getCommunes(
    @Query('province') province?: string,
    @Query('district') district?: string,
  ): Promise<{ communes: Array<{ id: string; commune: string }> }> {
    if (
      !province ||
      province.trim().length === 0 ||
      !district ||
      district.trim().length === 0
    ) {
      throw new BadRequestException(
        'province and district query parameters are required',
      );
    }
    const communes = await this.administrativeAreasService.getCommunes(
      province,
      district,
    );
    return { communes };
  }
}
