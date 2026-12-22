import * as crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MAX_APP_FEEDBACK_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  roadFloodedExperienceToBoolean,
} from '@plov-chrok/shared';
import { sanitizeTextInput } from '../common/text-sanitizer';
import { TelegramNotifierService } from '../notifications/telegram-notifier.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFloodReportDto } from './dto/create-flood-report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly telegramNotifier: TelegramNotifierService,
  ) {}

  private computeFingerprint(dto: CreateFloodReportDto): string {
    const secret =
      this.configService.get<string>('FINGERPRINT_SECRET') ||
      'plov-chrok-dev-fingerprint-secret';

    const normalized = JSON.stringify({
      ageGroup: dto.ageGroup,
      administrativeAreaId: dto.administrativeAreaId,
      areaFloodFrequency: dto.areaFloodFrequency,
      roadFloodedExperience: dto.roadFloodedExperience,
      floodLat: dto.floodLocation
        ? Number(dto.floodLocation.latitude.toFixed(4))
        : null,
      floodLng: dto.floodLocation
        ? Number(dto.floodLocation.longitude.toFixed(4))
        : null,
      floodDateType: dto.floodDateType ?? null,
      floodDate: dto.floodDate ?? null,
      floodMonths: dto.floodMonths ? Array.from(new Set(dto.floodMonths)).sort() : [],
      floodTimePeriod: dto.floodTimePeriod ?? null,
      floodDepth: dto.floodDepth ?? null,
      floodDuration: dto.floodDuration ?? null,
      otherLat: dto.otherFloodLocation
        ? Number(dto.otherFloodLocation.latitude.toFixed(4))
        : null,
      otherLng: dto.otherFloodLocation
        ? Number(dto.otherFloodLocation.longitude.toFixed(4))
        : null,
      dryLat: dto.dryRoadLocation
        ? Number(dto.dryRoadLocation.latitude.toFixed(4))
        : null,
      dryLng: dto.dryRoadLocation
        ? Number(dto.dryRoadLocation.longitude.toFixed(4))
        : null,
      appInterest: dto.appInterest,
      appFeedback: dto.appFeedback ?? null,
    });

    return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
  }

  async createPublicReport(dto: CreateFloodReportDto): Promise<{
    id: string;
    submittedAt: string;
    verificationStatus: 'Pending';
  }> {
    if (dto.website && dto.website.length > 0) {
      throw new BadRequestException('Invalid submission');
    }

    const area = await this.prisma.administrativeArea.findUnique({
      where: { id: dto.administrativeAreaId },
      select: {
        id: true,
        province: true,
        district: true,
        commune: true,
      },
    });

    if (!area) {
      throw new BadRequestException(
        'Selected administrative area was not found in Cambodia',
      );
    }

    if (area.province !== 'Phnom Penh') {
      throw new BadRequestException(
        'Flood reporting is currently limited to Phnom Penh',
      );
    }

    const hasFloodExperience = dto.roadFloodedExperience === 'Yes';
    if (hasFloodExperience && !dto.floodLocation) {
      throw new BadRequestException(
        'Please select the flooded road location on the map',
      );
    }

    const fingerprint = this.computeFingerprint(dto);
    const duplicateWindowStart = new Date(Date.now() - 15 * 60 * 1000);

    const exactDuplicate = await this.prisma.floodReport.findFirst({
      where: {
        submissionFingerprint: fingerprint,
        submittedAt: { gte: duplicateWindowStart },
      },
      select: { id: true },
    });

    if (exactDuplicate) {
      throw new ConflictException(
        'A similar report was already submitted recently. Thank you for helping!',
      );
    }

    if (dto.floodLocation) {
      const nearbyWindowStart = new Date(Date.now() - 10 * 60 * 1000);
      const floodDateValue =
        hasFloodExperience &&
        (dto.floodDateType === 'exact' || dto.floodDateType === 'estimated')
          ? dto.floodDate ?? null
          : null;

      const nearbyDuplicates = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT fr.id
        FROM "flood_reports" fr
        INNER JOIN "flood_locations" fl ON fl.flood_report_id = fr.id
        WHERE fr.submitted_at >= ${nearbyWindowStart}
          AND fr.administrative_area_id = ${dto.administrativeAreaId}::uuid
          AND (${floodDateValue}::date IS NULL OR fr.flood_date = ${floodDateValue}::date)
          AND ST_DWithin(
            fl.location,
            ST_SetSRID(ST_MakePoint(${dto.floodLocation.longitude}, ${dto.floodLocation.latitude}), 4326)::geography,
            30
          )
        LIMIT 1
      `;

      if (nearbyDuplicates.length > 0) {
        throw new ConflictException(
          'A report for this same road location was already received recently.',
        );
      }
    }

    const hasTimingInfo = hasFloodExperience || Boolean(dto.floodLocation);
    const isDatedFlood =
      hasTimingInfo &&
      (dto.floodDateType === 'exact' || dto.floodDateType === 'estimated');

    let normalizedFloodMonths: string[] = [];
    if (isDatedFlood) {
      normalizedFloodMonths = Array.from(new Set(dto.floodMonths ?? [])).sort();
      if (normalizedFloodMonths.length === 0 && dto.floodDate) {
        normalizedFloodMonths = [dto.floodDate.slice(0, 7)];
      }
      const nowIct = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const currentYearIct = nowIct.getUTCFullYear();
      const currentMonthIct = nowIct.getUTCMonth() + 1;
      for (const ym of normalizedFloodMonths) {
        const [y, m] = ym.split('-').map(Number);
        if (y > currentYearIct || (y === currentYearIct && m > currentMonthIct)) {
          throw new BadRequestException('Flood month cannot be in the future');
        }
      }
    }

    const effectiveFloodDate = isDatedFlood
      ? dto.floodDate ??
        (normalizedFloodMonths.length > 0
          ? `${normalizedFloodMonths[normalizedFloodMonths.length - 1]}-01`
          : null)
      : null;

    const floodDateParsed = effectiveFloodDate
      ? new Date(`${effectiveFloodDate}T00:00:00.000Z`)
      : null;

    const sanitizedAppFeedback = sanitizeTextInput(
      dto.appFeedback,
      MAX_APP_FEEDBACK_LENGTH,
    );

    const created = await this.prisma.$transaction(async (tx) => {
      const report = await tx.floodReport.create({
        data: {
          ageGroup: dto.ageGroup,
          administrativeAreaId: dto.administrativeAreaId,
          areaFloodFrequency: dto.areaFloodFrequency,
          roadFloodedBefore: roadFloodedExperienceToBoolean(
            dto.roadFloodedExperience,
          ),
          floodDate: floodDateParsed,
          floodDateType: hasTimingInfo ? dto.floodDateType ?? null : null,
          floodMonths: normalizedFloodMonths,
          floodTimePeriod: hasTimingInfo ? dto.floodTimePeriod ?? null : null,
          floodDepth: hasFloodExperience ? dto.floodDepth ?? null : null,
          floodDuration: hasFloodExperience ? dto.floodDuration ?? null : null,
          appInterest: dto.appInterest,
          appFeedback: sanitizedAppFeedback,
          verificationStatus: 'Pending',
          submissionFingerprint: fingerprint,
        },
        select: {
          id: true,
          submittedAt: true,
        },
      });

      if (dto.floodLocation) {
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
            ${report.id}::uuid,
            ${dto.floodLocation.latitude},
            ${dto.floodLocation.longitude},
            ${roadName},
            ${locationDescription},
            ${dto.floodLocation.floodFrequency},
            ST_SetSRID(ST_MakePoint(${dto.floodLocation.longitude}, ${dto.floodLocation.latitude}), 4326)::geography
          )
        `;
      }

      if (dto.otherFloodLocation) {
        const otherRoadName = sanitizeTextInput(
          dto.otherFloodLocation.roadName,
          MAX_ROAD_NAME_LENGTH,
        );

        await tx.$executeRaw`
          INSERT INTO "other_flood_locations" (
            "flood_report_id",
            "latitude",
            "longitude",
            "road_name",
            "flood_frequency",
            "location"
          )
          VALUES (
            ${report.id}::uuid,
            ${dto.otherFloodLocation.latitude},
            ${dto.otherFloodLocation.longitude},
            ${otherRoadName},
            ${dto.otherFloodLocation.floodFrequency},
            ST_SetSRID(ST_MakePoint(${dto.otherFloodLocation.longitude}, ${dto.otherFloodLocation.latitude}), 4326)::geography
          )
        `;
      }

      if (dto.dryRoadLocation) {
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
            ${report.id}::uuid,
            ${dto.dryRoadLocation.latitude},
            ${dto.dryRoadLocation.longitude},
            ${dryRoadName},
            ST_SetSRID(ST_MakePoint(${dto.dryRoadLocation.longitude}, ${dto.dryRoadLocation.latitude}), 4326)::geography
          )
        `;
      }

      return report;
    });

    void this.telegramNotifier.notifyNewReport({
      id: created.id,
      submittedAt: created.submittedAt,
      ageGroup: dto.ageGroup,
      administrativeArea: {
        province: area.province,
        district: area.district,
        commune: area.commune,
      },
      areaFloodFrequency: dto.areaFloodFrequency,
      roadFloodedExperience: dto.roadFloodedExperience,
      floodLocation: dto.floodLocation
        ? {
            latitude: dto.floodLocation.latitude,
            longitude: dto.floodLocation.longitude,
            roadName: sanitizeTextInput(
              dto.floodLocation.roadName,
              MAX_ROAD_NAME_LENGTH,
            ),
            locationDescription: sanitizeTextInput(
              dto.floodLocation.locationDescription,
              MAX_LOCATION_DESCRIPTION_LENGTH,
            ),
            floodFrequency: dto.floodLocation.floodFrequency,
          }
        : null,
      floodDateType: hasTimingInfo ? dto.floodDateType ?? null : null,
      floodDate: effectiveFloodDate,
      floodMonths: normalizedFloodMonths,
      floodTimePeriod: hasTimingInfo ? dto.floodTimePeriod ?? null : null,
      floodDepth: hasFloodExperience ? dto.floodDepth ?? null : null,
      floodDuration: hasFloodExperience ? dto.floodDuration ?? null : null,
      otherFloodLocation: dto.otherFloodLocation
        ? {
            latitude: dto.otherFloodLocation.latitude,
            longitude: dto.otherFloodLocation.longitude,
            roadName: sanitizeTextInput(
              dto.otherFloodLocation.roadName,
              MAX_ROAD_NAME_LENGTH,
            ),
            floodFrequency: dto.otherFloodLocation.floodFrequency,
          }
        : null,
      appInterest: dto.appInterest,
      appFeedback: sanitizedAppFeedback,
    });

    return {
      id: created.id,
      submittedAt: created.submittedAt.toISOString(),
      verificationStatus: 'Pending',
    };
  }
}
