import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AdminStatsDto,
  FloodReportDto,
  MAX_ADMIN_NOTES_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  PaginatedReportsResponse,
  roadFloodedExperienceToBoolean,
} from '@plov-chrok/shared';
import type {
  AgeGroup,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  RoadFloodFrequency,
  VerificationStatus,
} from '@plov-chrok/shared';
import { buildCsvDocument } from '../common/csv-export.util';
import { sanitizeTextInput } from '../common/text-sanitizer';
import { PrismaService } from '../prisma/prisma.service';
import { AdminReportQueryDto } from './dto/admin-report-query.dto';
import { AdminUpdateReportDto } from './dto/admin-update-report.dto';

const REPORT_INCLUDE = {
  administrativeArea: {
    select: {
      id: true,
      province: true,
      district: true,
      commune: true,
    },
  },
  floodLocation: {
    select: {
      id: true,
      latitude: true,
      longitude: true,
      roadName: true,
      locationDescription: true,
      floodFrequency: true,
    },
  },
  otherFloodLocation: {
    select: {
      id: true,
      latitude: true,
      longitude: true,
      roadName: true,
      floodFrequency: true,
    },
  },
  dryRoadLocation: {
    select: {
      id: true,
      latitude: true,
      longitude: true,
      roadName: true,
    },
  },
} as const;

type ReportWithRelations = Prisma.FloodReportGetPayload<{
  include: typeof REPORT_INCLUDE;
}>;

@Injectable()
export class AdminReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapReportToDto(report: ReportWithRelations): FloodReportDto {
    return {
      id: report.id,
      ageGroup: (report.ageGroup as AgeGroup | null) ?? null,
      administrativeAreaId: report.administrativeAreaId,
      administrativeArea: report.administrativeArea,
      areaFloodFrequency: report.areaFloodFrequency as AreaFloodFrequency,
      roadFloodedBefore: report.roadFloodedBefore,
      floodDate: report.floodDate
        ? report.floodDate.toISOString().slice(0, 10)
        : null,
      floodDateType: (report.floodDateType as FloodDateType | null) ?? null,
      floodTimePeriod:
        (report.floodTimePeriod as FloodTimePeriod | null) ?? null,
      floodDepth: (report.floodDepth as FloodDepth | null) ?? null,
      floodDuration: (report.floodDuration as FloodDuration | null) ?? null,
      submittedAt: report.submittedAt.toISOString(),
      verificationStatus: report.verificationStatus as VerificationStatus,
      adminNotes: report.adminNotes,
      reviewedAt: report.reviewedAt ? report.reviewedAt.toISOString() : null,
      createdAt: report.createdAt.toISOString(),
      floodLocation: report.floodLocation
        ? {
            ...report.floodLocation,
            floodFrequency:
              (report.floodLocation.floodFrequency as RoadFloodFrequency | null) ??
              null,
          }
        : null,
      otherFloodLocation: report.otherFloodLocation
        ? {
            ...report.otherFloodLocation,
            floodFrequency:
              (report.otherFloodLocation.floodFrequency as RoadFloodFrequency | null) ??
              null,
          }
        : null,
      dryRoadLocation: report.dryRoadLocation,
    };
  }

  private buildWhereClause(query: AdminReportQueryDto): Prisma.FloodReportWhereInput {
    const where: Prisma.FloodReportWhereInput = {};

    if (query.status) {
      where.verificationStatus = query.status;
    }

    if (query.areaFloodFrequency) {
      where.areaFloodFrequency = query.areaFloodFrequency;
    }

    if (query.floodDepth) {
      where.floodDepth = query.floodDepth;
    }

    if (query.province || query.district) {
      where.administrativeArea = {
        ...(query.province ? { province: query.province.trim() } : {}),
        ...(query.district ? { district: query.district.trim() } : {}),
      };
    }

    if (query.dateFrom || query.dateTo) {
      const submittedAt: Prisma.DateTimeFilter = {};
      if (query.dateFrom) {
        submittedAt.gte = new Date(`${query.dateFrom}T00:00:00.000Z`);
      }
      if (query.dateTo) {
        submittedAt.lte = new Date(`${query.dateTo}T23:59:59.999Z`);
      }
      where.submittedAt = submittedAt;
    }

    const searchTerm = query.search?.trim();
    if (searchTerm) {
      const orConditions: Prisma.FloodReportWhereInput[] = [
        {
          administrativeArea: {
            province: { contains: searchTerm, mode: 'insensitive' },
          },
        },
        {
          administrativeArea: {
            district: { contains: searchTerm, mode: 'insensitive' },
          },
        },
        {
          administrativeArea: {
            commune: { contains: searchTerm, mode: 'insensitive' },
          },
        },
        {
          floodLocation: {
            is: {
              roadName: { contains: searchTerm, mode: 'insensitive' },
            },
          },
        },
        {
          floodLocation: {
            is: {
              locationDescription: { contains: searchTerm, mode: 'insensitive' },
            },
          },
        },
        {
          dryRoadLocation: {
            is: {
              roadName: { contains: searchTerm, mode: 'insensitive' },
            },
          },
        },
      ];

      if (
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          searchTerm,
        )
      ) {
        orConditions.push({ id: searchTerm });
      }

      where.OR = orConditions;
    }

    return where;
  }

  async listReports(
    query: AdminReportQueryDto,
  ): Promise<PaginatedReportsResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = this.buildWhereClause(query);

    const [total, rows] = await Promise.all([
      this.prisma.floodReport.count({ where }),
      this.prisma.floodReport.findMany({
        where,
        include: REPORT_INCLUDE,
        orderBy: { submittedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => this.mapReportToDto(row)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getStats(): Promise<AdminStatsDto> {
    const [
      total,
      pending,
      verified,
      rejected,
      withFloodLocation,
      withDryRoadLocation,
      provinceRows,
    ] = await Promise.all([
      this.prisma.floodReport.count(),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Pending' } }),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Verified' } }),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Rejected' } }),
      this.prisma.floodLocation.count(),
      this.prisma.dryRoadLocation.count(),
      this.prisma.$queryRaw<Array<{ province: string; count: bigint }>>`
        SELECT aa.province, COUNT(fr.id) AS count
        FROM "flood_reports" fr
        INNER JOIN "administrative_areas" aa ON aa.id = fr.administrative_area_id
        GROUP BY aa.province
        ORDER BY count DESC, aa.province ASC
        LIMIT 10
      `,
    ]);

    return {
      total,
      pending,
      verified,
      rejected,
      withFloodLocation,
      withDryRoadLocation,
      byProvince: provinceRows.map((row) => ({
        province: row.province,
        count: Number(row.count),
      })),
    };
  }

  async getMapReports(query: AdminReportQueryDto): Promise<FloodReportDto[]> {
    const baseWhere = this.buildWhereClause(query);
    const where: Prisma.FloodReportWhereInput = {
      ...baseWhere,
      AND: [
        {
          OR: [
            { floodLocation: { isNot: null } },
            { otherFloodLocation: { isNot: null } },
            { dryRoadLocation: { isNot: null } },
          ],
        },
      ],
    };

    const rows = await this.prisma.floodReport.findMany({
      where,
      include: REPORT_INCLUDE,
      orderBy: { submittedAt: 'desc' },
      take: 1000,
    });

    return rows.map((row) => this.mapReportToDto(row));
  }

  async getReportById(id: string): Promise<FloodReportDto> {
    const report = await this.prisma.floodReport.findUnique({
      where: { id },
      include: REPORT_INCLUDE,
    });

    if (!report) {
      throw new NotFoundException('Flood report not found');
    }

    return this.mapReportToDto(report);
  }

  async updateReport(
    id: string,
    dto: AdminUpdateReportDto,
    adminId: string,
  ): Promise<FloodReportDto> {
    const existing = await this.prisma.floodReport.findUnique({
      where: { id },
      include: REPORT_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException('Flood report not found');
    }

    if (dto.administrativeAreaId) {
      const area = await this.prisma.administrativeArea.findUnique({
        where: { id: dto.administrativeAreaId },
        select: { id: true },
      });
      if (!area) {
        throw new BadRequestException('Administrative area not found');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const data: Prisma.FloodReportUpdateInput = {};

      if (dto.ageGroup !== undefined) {
        data.ageGroup = dto.ageGroup;
      }
      if (dto.administrativeAreaId !== undefined) {
        data.administrativeArea = {
          connect: { id: dto.administrativeAreaId },
        };
      }
      if (dto.areaFloodFrequency !== undefined) {
        data.areaFloodFrequency = dto.areaFloodFrequency;
      }
      if (dto.roadFloodedExperience !== undefined) {
        data.roadFloodedBefore = roadFloodedExperienceToBoolean(
          dto.roadFloodedExperience,
        );
      }
      if (dto.floodDateType !== undefined) {
        data.floodDateType = dto.floodDateType;
        if (dto.floodDateType === 'not_sure' || dto.floodDateType === null) {
          data.floodDate = null;
        }
      }
      if (dto.floodDate !== undefined) {
        data.floodDate =
          dto.floodDate === null
            ? null
            : new Date(`${dto.floodDate}T00:00:00.000Z`);
      }
      if (dto.floodTimePeriod !== undefined) {
        data.floodTimePeriod = dto.floodTimePeriod;
      }
      if (dto.floodDepth !== undefined) {
        data.floodDepth = dto.floodDepth;
      }
      if (dto.floodDuration !== undefined) {
        data.floodDuration = dto.floodDuration;
      }
      if (dto.adminNotes !== undefined) {
        data.adminNotes = sanitizeTextInput(
          dto.adminNotes,
          MAX_ADMIN_NOTES_LENGTH,
        );
      }
      if (dto.verificationStatus !== undefined) {
        data.verificationStatus = dto.verificationStatus;
        data.reviewedAt = new Date();
        data.reviewedBy = { connect: { id: adminId } };
      }

      if (Object.keys(data).length > 0) {
        await tx.floodReport.update({
          where: { id },
          data,
        });
      }

      if (dto.floodLocation === null) {
        await tx.$executeRaw`
          DELETE FROM "flood_locations" WHERE "flood_report_id" = ${id}::uuid
        `;
      } else if (dto.floodLocation !== undefined) {
        const roadName = sanitizeTextInput(
          dto.floodLocation.roadName,
          MAX_ROAD_NAME_LENGTH,
        );
        const locationDescription = sanitizeTextInput(
          dto.floodLocation.locationDescription,
          MAX_LOCATION_DESCRIPTION_LENGTH,
        );

        await tx.$executeRaw`
          INSERT INTO "flood_locations" (
            "flood_report_id",
            "latitude",
            "longitude",
            "road_name",
            "location_description",
            "flood_frequency",
            "location"
          )
          VALUES (
            ${id}::uuid,
            ${dto.floodLocation.latitude},
            ${dto.floodLocation.longitude},
            ${roadName},
            ${locationDescription},
            ${dto.floodLocation.floodFrequency ?? null},
            ST_SetSRID(ST_MakePoint(${dto.floodLocation.longitude}, ${dto.floodLocation.latitude}), 4326)::geography
          )
          ON CONFLICT ("flood_report_id") DO UPDATE SET
            "latitude" = EXCLUDED."latitude",
            "longitude" = EXCLUDED."longitude",
            "road_name" = EXCLUDED."road_name",
            "location_description" = EXCLUDED."location_description",
            "flood_frequency" = EXCLUDED."flood_frequency",
            "location" = EXCLUDED."location"
        `;
      }

      if (dto.dryRoadLocation === null) {
        await tx.$executeRaw`
          DELETE FROM "dry_road_locations" WHERE "flood_report_id" = ${id}::uuid
        `;
      } else if (dto.dryRoadLocation !== undefined) {
        const dryRoadName = sanitizeTextInput(
          dto.dryRoadLocation.roadName,
          MAX_ROAD_NAME_LENGTH,
        );

        await tx.$executeRaw`
          INSERT INTO "dry_road_locations" (
            "flood_report_id",
            "latitude",
            "longitude",
            "road_name",
            "location"
          )
          VALUES (
            ${id}::uuid,
            ${dto.dryRoadLocation.latitude},
            ${dto.dryRoadLocation.longitude},
            ${dryRoadName},
            ST_SetSRID(ST_MakePoint(${dto.dryRoadLocation.longitude}, ${dto.dryRoadLocation.latitude}), 4326)::geography
          )
          ON CONFLICT ("flood_report_id") DO UPDATE SET
            "latitude" = EXCLUDED."latitude",
            "longitude" = EXCLUDED."longitude",
            "road_name" = EXCLUDED."road_name",
            "location" = EXCLUDED."location"
        `;
      }

      return tx.floodReport.findUniqueOrThrow({
        where: { id },
        include: REPORT_INCLUDE,
      });
    });

    return this.mapReportToDto(updated);
  }

  async exportCsv(query: AdminReportQueryDto): Promise<string> {
    const where = this.buildWhereClause(query);
    const rows = await this.prisma.floodReport.findMany({
      where,
      include: REPORT_INCLUDE,
      orderBy: { submittedAt: 'desc' },
    });

    const headers = [
      'report_id',
      'submitted_at',
      'verification_status',
      'age_group',
      'province',
      'district',
      'commune',
      'area_flood_frequency',
      'road_flooded_before',
      'flood_date',
      'flood_date_type',
      'flood_time_period',
      'flood_depth',
      'flood_duration',
      'flood_latitude',
      'flood_longitude',
      'flood_road_name',
      'flood_location_description',
      'flood_road_frequency',
      'other_flood_latitude',
      'other_flood_longitude',
      'other_flood_road_name',
      'other_flood_road_frequency',
      'dry_road_latitude',
      'dry_road_longitude',
      'dry_road_name',
      'reviewed_at',
      'admin_notes',
    ];

    const dataRows = rows.map((row) => [
      row.id,
      row.submittedAt.toISOString(),
      row.verificationStatus,
      row.ageGroup ?? '',
      row.administrativeArea.province,
      row.administrativeArea.district,
      row.administrativeArea.commune,
      row.areaFloodFrequency,
      row.roadFloodedBefore === null
        ? 'Not sure'
        : row.roadFloodedBefore
          ? 'Yes'
          : 'No',
      row.floodDate ? row.floodDate.toISOString().slice(0, 10) : '',
      row.floodDateType ?? '',
      row.floodTimePeriod ?? '',
      row.floodDepth ?? '',
      row.floodDuration ?? '',
      row.floodLocation?.latitude ?? '',
      row.floodLocation?.longitude ?? '',
      row.floodLocation?.roadName ?? '',
      row.floodLocation?.locationDescription ?? '',
      row.floodLocation?.floodFrequency ?? '',
      row.otherFloodLocation?.latitude ?? '',
      row.otherFloodLocation?.longitude ?? '',
      row.otherFloodLocation?.roadName ?? '',
      row.otherFloodLocation?.floodFrequency ?? '',
      row.dryRoadLocation?.latitude ?? '',
      row.dryRoadLocation?.longitude ?? '',
      row.dryRoadLocation?.roadName ?? '',
      row.reviewedAt ? row.reviewedAt.toISOString() : '',
      row.adminNotes ?? '',
    ]);

    return buildCsvDocument(headers, dataRows);
  }

  async exportGeoJson(query: AdminReportQueryDto) {
    const reports = await this.getMapReports(query);
    const features: Array<Record<string, unknown>> = [];

    for (const report of reports) {
      if (report.floodLocation) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [
              report.floodLocation.longitude,
              report.floodLocation.latitude,
            ],
          },
          properties: {
            reportId: report.id,
            featureKind: 'flood_location',
            verificationStatus: report.verificationStatus,
            province: report.administrativeArea.province,
            district: report.administrativeArea.district,
            commune: report.administrativeArea.commune,
            areaFloodFrequency: report.areaFloodFrequency,
            ageGroup: report.ageGroup,
            floodDate: report.floodDate,
            floodDateType: report.floodDateType,
            floodTimePeriod: report.floodTimePeriod,
            floodDepth: report.floodDepth,
            floodDuration: report.floodDuration,
            roadName: report.floodLocation.roadName,
            locationDescription: report.floodLocation.locationDescription,
            floodFrequency: report.floodLocation.floodFrequency,
            submittedAt: report.submittedAt,
          },
        });
      }

      if (report.otherFloodLocation) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [
              report.otherFloodLocation.longitude,
              report.otherFloodLocation.latitude,
            ],
          },
          properties: {
            reportId: report.id,
            featureKind: 'other_flood_location',
            verificationStatus: report.verificationStatus,
            province: report.administrativeArea.province,
            district: report.administrativeArea.district,
            commune: report.administrativeArea.commune,
            roadName: report.otherFloodLocation.roadName,
            floodFrequency: report.otherFloodLocation.floodFrequency,
            submittedAt: report.submittedAt,
          },
        });
      }

      if (report.dryRoadLocation) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [
              report.dryRoadLocation.longitude,
              report.dryRoadLocation.latitude,
            ],
          },
          properties: {
            reportId: report.id,
            featureKind: 'dry_road_location',
            verificationStatus: report.verificationStatus,
            province: report.administrativeArea.province,
            district: report.administrativeArea.district,
            commune: report.administrativeArea.commune,
            roadName: report.dryRoadLocation.roadName,
            submittedAt: report.submittedAt,
          },
        });
      }
    }

    return {
      type: 'FeatureCollection',
      features,
    };
  }
}
