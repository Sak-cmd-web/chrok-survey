import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  RoadFloodedExperience,
  RoadFloodFrequency,
} from '@plov-chrok/shared';

export interface NewReportNotificationPayload {
  id: string;
  submittedAt: Date;
  ageGroup?: AgeGroup | null;
  administrativeArea: {
    province: string;
    district: string;
    commune: string;
  };
  areaFloodFrequency: AreaFloodFrequency;
  roadFloodedExperience: RoadFloodedExperience;
  floodLocation?: {
    latitude: number;
    longitude: number;
    roadName: string | null;
    locationDescription: string | null;
    floodFrequency?: RoadFloodFrequency | null;
  } | null;
  floodDateType?: FloodDateType | null;
  floodDate?: string | null;
  floodMonths?: string[];
  floodTimePeriod?: FloodTimePeriod | null;
  floodDepth?: FloodDepth | null;
  floodDuration?: FloodDuration | null;
  otherFloodLocation?: {
    latitude: number;
    longitude: number;
    roadName: string | null;
    floodFrequency?: RoadFloodFrequency | null;
  } | null;
  appInterest?: AppInterest | null;
  appFeedback?: string | null;
}

function escapeTelegramHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatOsmLink(lat: number, lng: number): string {
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${latStr}&mlon=${lngStr}#map=17/${latStr}/${lngStr}`;
}

function formatCambodiaTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

@Injectable()
export class TelegramNotifierService {
  private readonly logger = new Logger(TelegramNotifierService.name);

  constructor(private readonly configService: ConfigService) {}

  formatReportMessage(payload: NewReportNotificationPayload): string {
    const lines: string[] = [
      '🌊 <b>New Plov Chrok Flood Report</b>',
      `<b>ID:</b> <code>${escapeTelegramHtml(payload.id)}</code>`,
      `<b>Submitted (ICT):</b> ${escapeTelegramHtml(formatCambodiaTime(payload.submittedAt))}`,
      '',
      `<b>Q01 Age Group:</b> ${escapeTelegramHtml(payload.ageGroup ?? 'Not provided')}`,
      `<b>Q02 Area:</b> ${escapeTelegramHtml(payload.administrativeArea.commune)}, ${escapeTelegramHtml(payload.administrativeArea.district)}, ${escapeTelegramHtml(payload.administrativeArea.province)}`,
      `<b>Q03 Area Floods:</b> ${escapeTelegramHtml(payload.areaFloodFrequency)}`,
      `<b>Q04 Commute Road Flooded:</b> ${escapeTelegramHtml(payload.roadFloodedExperience)}`,
    ];

    if (payload.floodLocation) {
      const { latitude, longitude, roadName, locationDescription, floodFrequency } =
        payload.floodLocation;
      const label =
        payload.roadFloodedExperience === 'Yes'
          ? 'Q05 Flooded Road'
          : 'Q05 Observed Flooded Road';
      lines.push(
        `<b>${label}:</b> <a href="${formatOsmLink(latitude, longitude)}">${latitude.toFixed(6)}, ${longitude.toFixed(6)}</a>`,
      );
      if (floodFrequency) {
        lines.push(`<b>Road Flood Frequency:</b> ${escapeTelegramHtml(floodFrequency)}`);
      }
      if (roadName) {
        lines.push(`<b>Road Name:</b> ${escapeTelegramHtml(roadName)}`);
      }
      if (locationDescription) {
        lines.push(
          `<b>Description:</b> ${escapeTelegramHtml(locationDescription)}`,
        );
      }
    } else if (payload.roadFloodedExperience !== 'Yes') {
      lines.push('<b>Q05 Observed Flooded Road:</b> Skipped');
    }

    if (payload.roadFloodedExperience === 'Yes' || payload.floodLocation) {
      const monthText =
        payload.floodDateType === 'not_sure'
          ? 'Not sure'
          : payload.floodMonths && payload.floodMonths.length > 0
            ? payload.floodMonths.join(', ')
            : payload.floodDate
              ? payload.floodDate.slice(0, 7)
              : 'Not sure';
      lines.push(`<b>Q06 Flood Month:</b> ${escapeTelegramHtml(monthText)}`);
      lines.push(
        `<b>Q07 Time Seen:</b> ${escapeTelegramHtml(payload.floodTimePeriod ?? 'Not sure')}`,
      );
    }

    if (payload.roadFloodedExperience === 'Yes') {
      lines.push(
        `<b>Q08 Water Depth:</b> ${escapeTelegramHtml(payload.floodDepth ?? 'Not sure')}`,
      );
      lines.push(
        `<b>Q09 Duration:</b> ${escapeTelegramHtml(payload.floodDuration ?? 'Not sure')}`,
      );

      if (payload.otherFloodLocation) {
        const { latitude, longitude, roadName, floodFrequency } =
          payload.otherFloodLocation;
        lines.push(
          `<b>Q10 Other Flooded Road:</b> <a href="${formatOsmLink(latitude, longitude)}">${latitude.toFixed(6)}, ${longitude.toFixed(6)}</a>`,
        );
        if (floodFrequency) {
          lines.push(
            `<b>Other Road Flood Frequency:</b> ${escapeTelegramHtml(floodFrequency)}`,
          );
        }
        if (roadName) {
          lines.push(
            `<b>Other Road Name:</b> ${escapeTelegramHtml(roadName)}`,
          );
        }
      }
    }

    if (payload.appInterest) {
      lines.push(
        `<b>App Interest:</b> ${escapeTelegramHtml(payload.appInterest)}`,
      );
    }
    if (payload.appFeedback) {
      lines.push(
        `<b>App Feedback:</b> ${escapeTelegramHtml(payload.appFeedback)}`,
      );
    }

    const adminUrl =
      this.configService.get<string>('ADMIN_DASHBOARD_URL')?.trim() ||
      'https://plov-chrok.vercel.app/admin';
    lines.push('', `🔎 <a href="${escapeTelegramHtml(adminUrl)}">Review in Admin Dashboard</a>`);

    return lines.join('\n');
  }

  async notifyNewReport(payload: NewReportNotificationPayload): Promise<void> {
    const token = this.configService.get<string>('TELEGRAM_BOT_TOKEN')?.trim();
    const chatIdsRaw = this.configService
      .get<string>('TELEGRAM_CHAT_ID')
      ?.trim();

    if (!token || !chatIdsRaw) {
      return;
    }

    const chatIds = chatIdsRaw
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);

    if (chatIds.length === 0) {
      return;
    }

    const text = this.formatReportMessage(payload);
    const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;

    await Promise.all(
      chatIds.map(async (chatId) => {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text,
              parse_mode: 'HTML',
              disable_web_page_preview: true,
            }),
            signal: AbortSignal.timeout(5000),
          });

          if (!response.ok) {
            this.logger.warn(
              `Telegram notification failed for chat ${chatId} with HTTP ${response.status}`,
            );
          }
        } catch (error) {
          this.logger.warn(
            `Telegram notification request error for chat ${chatId}: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );
        }
      }),
    );
  }
}
