import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { AuthenticatedAdmin, CurrentAdmin, Roles } from '../auth/auth.decorators';
import { RolesGuard } from '../auth/roles.guard';
import { AdminReportsService } from './admin-reports.service';
import { AdminReportQueryDto } from './dto/admin-report-query.dto';
import { AdminUpdateReportDto } from './dto/admin-update-report.dto';

@Controller('admin/reports')
@UseGuards(AdminAuthGuard, RolesGuard)
@Roles('ADMIN', 'SUPER_ADMIN')
export class AdminReportsController {
  constructor(private readonly adminReportsService: AdminReportsService) {}

  @Get()
  async listReports(@Query() query: AdminReportQueryDto) {
    return this.adminReportsService.listReports(query);
  }

  @Get('stats')
  async getStats() {
    return this.adminReportsService.getStats();
  }

  @Get('map')
  async getMapReports(@Query() query: AdminReportQueryDto) {
    const items = await this.adminReportsService.getMapReports(query);
    return { items };
  }

  @Get('export/csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCsv(
    @Query() query: AdminReportQueryDto,
    @Res() response: Response,
  ) {
    const csv = await this.adminReportsService.exportCsv(query);
    const dateStamp = new Date().toISOString().slice(0, 10);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="plov-chrok-reports-${dateStamp}.csv"`,
    );
    response.send(csv);
  }

  @Get('export/geojson')
  @Header('Content-Type', 'application/geo+json; charset=utf-8')
  async exportGeoJson(
    @Query() query: AdminReportQueryDto,
    @Res() response: Response,
  ) {
    const geojson = await this.adminReportsService.exportGeoJson(query);
    const dateStamp = new Date().toISOString().slice(0, 10);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="plov-chrok-reports-${dateStamp}.geojson"`,
    );
    response.json(geojson);
  }

  @Get(':id')
  async getReport(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.adminReportsService.getReportById(id);
  }

  @Patch(':id')
  async updateReport(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: AdminUpdateReportDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
  ) {
    return this.adminReportsService.updateReport(id, dto, admin.id);
  }
}
