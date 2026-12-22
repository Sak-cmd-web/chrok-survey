import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  AdminStatsDto,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  FloodReportDto,
  MAX_ADMIN_NOTES_LENGTH,
  MAX_APP_FEEDBACK_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  PaginatedReportsResponse,
  ROAD_FLOOD_FREQUENCY_OPTIONS,
  roadFloodedExperienceToBoolean,
} from '@plov-chrok/shared';
import type {
  AgeGroup,
  AppInterest,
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
      floodMonths: report.floodMonths ?? [],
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
      appInterest: (report.appInterest as AppInterest | null) ?? null,
      appFeedback: report.appFeedback ?? null,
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

  private orderBreakdown(
    orderedLabels: readonly string[],
    rawRows: Array<{ label: string | null; count: bigint | number }>,
    fallbackLabel?: string,
  ) {
    const counts = new Map<string, number>();
    for (const row of rawRows) {
      const key = row.label ?? fallbackLabel;
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + Number(row.count));
    }

    const items = orderedLabels
      .map((label) => ({
        label,
        count: counts.get(label) ?? 0,
      }))
      .filter((item) => item.count > 0);

    if (fallbackLabel && (counts.get(fallbackLabel) ?? 0) > 0) {
      items.push({
        label: fallbackLabel,
        count: counts.get(fallbackLabel) ?? 0,
      });
    }

    return items;
  }

  async getStats(): Promise<AdminStatsDto> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000);
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    const [
      total,
      pending,
      verified,
      rejected,
      submittedLast7Days,
      withFloodLocation,
      withOtherFloodLocation,
      withDryRoadLocation,
      provinceRows,
      districtRows,
      commuteByDistrictRows,
      ageRows,
      areaFreqRows,
      commuteRows,
      roadFreqRows,
      depthRows,
      durationRows,
      timePeriodRows,
      monthRows,
      dailyRows,
      appInterestRows,
    ] = await Promise.all([
      this.prisma.floodReport.count(),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Pending' } }),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Verified' } }),
      this.prisma.floodReport.count({ where: { verificationStatus: 'Rejected' } }),
      this.prisma.floodReport.count({
        where: { submittedAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.floodLocation.count(),
      this.prisma.otherFloodLocation.count(),
      this.prisma.dryRoadLocation.count(),
      this.prisma.$queryRaw<Array<{ province: string; count: bigint }>>`
        SELECT aa.province, COUNT(fr.id) AS count
        FROM "flood_reports" fr
        INNER JOIN "administrative_areas" aa ON aa.id = fr.administrative_area_id
        GROUP BY aa.province
        ORDER BY count DESC, aa.province ASC
        LIMIT 10
      `,
      this.prisma.$queryRaw<
        Array<{ province: string; district: string; count: bigint }>
      >`
        SELECT aa.province, aa.district, COUNT(fr.id) AS count
        FROM "flood_reports" fr
        INNER JOIN "administrative_areas" aa ON aa.id = fr.administrative_area_id
        GROUP BY aa.province, aa.district
        ORDER BY count DESC, aa.district ASC
        LIMIT 8
      `,
      this.prisma.$queryRaw<
        Array<{
          province: string;
          district: string;
          yes_count: bigint;
          no_count: bigint;
          not_sure_count: bigint;
          total_count: bigint;
        }>
      >`
        SELECT
          aa.province,
          aa.district,
          COUNT(fr.id) FILTER (WHERE fr."road_flooded_before" IS TRUE) AS yes_count,
          COUNT(fr.id) FILTER (WHERE fr."road_flooded_before" IS FALSE) AS no_count,
          COUNT(fr.id) FILTER (WHERE fr."road_flooded_before" IS NULL AND fr.id IS NOT NULL) AS not_sure_count,
          COUNT(fr.id) AS total_count
        FROM "administrative_areas" aa
        LEFT JOIN "flood_reports" fr ON fr.administrative_area_id = aa.id
        WHERE aa.province = 'Phnom Penh' OR fr.id IS NOT NULL
        GROUP BY aa.province, aa.district
        ORDER BY total_count DESC, aa.district ASC
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "age_group" AS label, COUNT(*) AS count
        FROM "flood_reports"
        GROUP BY "age_group"
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "area_flood_frequency" AS label, COUNT(*) AS count
        FROM "flood_reports"
        GROUP BY "area_flood_frequency"
      `,
      this.prisma.$queryRaw<Array<{ label: string; count: bigint }>>`
        SELECT
          CASE
            WHEN "road_flooded_before" IS TRUE THEN 'Yes'
            WHEN "road_flooded_before" IS FALSE THEN 'No'
            ELSE 'Not sure'
          END AS label,
          COUNT(*) AS count
        FROM "flood_reports"
        GROUP BY 1
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "flood_frequency" AS label, COUNT(*) AS count
        FROM (
          SELECT "flood_frequency" FROM "flood_locations"
          UNION ALL
          SELECT "flood_frequency" FROM "other_flood_locations"
        ) combined
        WHERE "flood_frequency" IS NOT NULL
        GROUP BY "flood_frequency"
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "flood_depth" AS label, COUNT(*) AS count
        FROM "flood_reports"
        WHERE "flood_depth" IS NOT NULL
        GROUP BY "flood_depth"
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "flood_duration" AS label, COUNT(*) AS count
        FROM "flood_reports"
        WHERE "flood_duration" IS NOT NULL
        GROUP BY "flood_duration"
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "flood_time_period" AS label, COUNT(*) AS count
        FROM "flood_reports"
        WHERE "flood_time_period" IS NOT NULL
        GROUP BY "flood_time_period"
      `,
      this.prisma.$queryRaw<Array<{ month: number; count: bigint }>>`
        SELECT month, COUNT(*) AS count
        FROM (
          SELECT SPLIT_PART(unnested_month, '-', 2)::int AS month
          FROM "flood_reports",
               LATERAL UNNEST("flood_months") AS unnested_month
          WHERE cardinality("flood_months") > 0
          UNION ALL
          SELECT EXTRACT(MONTH FROM "flood_date")::int AS month
          FROM "flood_reports"
          WHERE cardinality("flood_months") = 0
            AND "flood_date" IS NOT NULL
        ) months
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      this.prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
        SELECT TO_CHAR("submitted_at" AT TIME ZONE 'Asia/Phnom_Penh', 'YYYY-MM-DD') AS day,
               COUNT(*) AS count
        FROM "flood_reports"
        WHERE "submitted_at" >= ${fourteenDaysAgo}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      this.prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
        SELECT "app_interest" AS label, COUNT(*) AS count
        FROM "flood_reports"
        GROUP BY "app_interest"
      `,
    ]);

    const monthCountMap = new Map<number, number>(
      monthRows.map((row) => [Number(row.month), Number(row.count)]),
    );
    const byFloodMonth = monthNames.map((label, idx) => ({
      month: idx + 1,
      label,
      count: monthCountMap.get(idx + 1) ?? 0,
    }));

    const dailyCountMap = new Map<string, number>(
      dailyRows.map((row) => [row.day, Number(row.count)]),
    );
    const submissionsLast14Days: Array<{ date: string; count: number }> = [];
    const phnomPenhFmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Phnom_Penh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
      const isoDay = phnomPenhFmt.format(d);
      submissionsLast14Days.push({
        date: isoDay,
        count: dailyCountMap.get(isoDay) ?? 0,
      });
    }

    return {
      total,
      pending,
      verified,
      rejected,
      submittedLast7Days,
      withFloodLocation,
      withOtherFloodLocation,
      withDryRoadLocation,
      byProvince: provinceRows.map((row) => ({
        province: row.province,
        count: Number(row.count),
      })),
      byDistrict: districtRows.map((row) => ({
        province: row.province,
        district: row.district,
        count: Number(row.count),
      })),
      commuteByDistrict: commuteByDistrictRows.map((row) => ({
        province: row.province,
        district: row.district,
        yesCount: Number(row.yes_count),
        noCount: Number(row.no_count),
        notSureCount: Number(row.not_sure_count),
        totalCount: Number(row.total_count),
      })),
      byAgeGroup: this.orderBreakdown(
        AGE_GROUP_OPTIONS,
        ageRows,
        'Not recorded',
      ),
      byAreaFloodFrequency: this.orderBreakdown(
        AREA_FLOOD_FREQUENCY_OPTIONS,
        areaFreqRows,
      ),
      byCommuteExperience: this.orderBreakdown(
        ['Yes', 'No', 'Not sure'],
        commuteRows,
      ),
      byRoadFloodFrequency: this.orderBreakdown(
        ROAD_FLOOD_FREQUENCY_OPTIONS,
        roadFreqRows,
      ),
      byFloodDepth: this.orderBreakdown(FLOOD_DEPTH_OPTIONS, depthRows),
      byFloodDuration: this.orderBreakdown(
        FLOOD_DURATION_OPTIONS,
        durationRows,
      ),
      byFloodTimePeriod: this.orderBreakdown(
        FLOOD_TIME_PERIOD_OPTIONS,
        timePeriodRows,
      ),
      byFloodMonth,
      submissionsLast14Days,
      byAppInterest: this.orderBreakdown(
        APP_INTEREST_OPTIONS,
        appInterestRows,
        'Not recorded',
      ),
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
          data.floodMonths = [];
        }
      }
      if (dto.floodDate !== undefined) {
        data.floodDate =
          dto.floodDate === null
            ? null
            : new Date(`${dto.floodDate}T00:00:00.000Z`);
      }
      if (dto.floodMonths !== undefined) {
        const cleanedMonths = Array.from(new Set(dto.floodMonths)).sort();
        data.floodMonths = cleanedMonths;
        if (cleanedMonths.length > 0 && dto.floodDate === undefined) {
          data.floodDate = new Date(
            `${cleanedMonths[cleanedMonths.length - 1]}-01T00:00:00.000Z`,
          );
        }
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
      if (dto.appInterest !== undefined) {
        data.appInterest = dto.appInterest;
      }
      if (dto.appFeedback !== undefined) {
        data.appFeedback = sanitizeTextInput(
          dto.appFeedback,
          MAX_APP_FEEDBACK_LENGTH,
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
      'flood_months',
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
      'app_interest',
      'app_feedback',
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
      row.floodMonths.length > 0
        ? row.floodMonths.join('; ')
        : row.floodDate
          ? row.floodDate.toISOString().slice(0, 7)
          : '',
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
      row.appInterest ?? '',
      row.appFeedback ?? '',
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
            floodMonths: report.floodMonths,
            floodDateType: report.floodDateType,
            floodTimePeriod: report.floodTimePeriod,
            floodDepth: report.floodDepth,
            floodDuration: report.floodDuration,
            roadName: report.floodLocation.roadName,
            locationDescription: report.floodLocation.locationDescription,
            floodFrequency: report.floodLocation.floodFrequency,
            appInterest: report.appInterest,
            appFeedback: report.appFeedback,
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
