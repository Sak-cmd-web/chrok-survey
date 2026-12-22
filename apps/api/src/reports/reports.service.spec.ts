import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ReportsService } from './reports.service';
import type { TelegramNotifierService } from '../notifications/telegram-notifier.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { CreateFloodReportDto } from './dto/create-flood-report.dto';

describe('ReportsService', () => {
  const validAreaId = '11111111-1111-4111-8111-111111111111';

  function createService(overrides?: {
    areaFound?: boolean;
    province?: string;
    exactDuplicate?: boolean;
    nearbyDuplicate?: boolean;
  }) {
    const txMock = {
      floodReport: {
        create: jest.fn().mockResolvedValue({
          id: '22222222-2222-4222-8222-222222222222',
          submittedAt: new Date('2026-12-20T10:00:00.000Z'),
        }),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
    };

    const prismaMock = {
      administrativeArea: {
        findUnique: jest.fn().mockResolvedValue(
          overrides?.areaFound === false
            ? null
            : {
                id: validAreaId,
                province: overrides?.province ?? 'Phnom Penh',
                district: 'Chamkar Mon',
                commune: 'Tonle Basak',
              },
        ),
      },
      floodReport: {
        findFirst: jest
          .fn()
          .mockResolvedValue(
            overrides?.exactDuplicate ? { id: 'existing-id' } : null,
          ),
      },
      $queryRaw: jest
        .fn()
        .mockResolvedValue(
          overrides?.nearbyDuplicate ? [{ id: 'nearby-id' }] : [],
        ),
      $transaction: jest
        .fn()
        .mockImplementation(async (cb: (tx: typeof txMock) => unknown) =>
          cb(txMock),
        ),
    } as unknown as PrismaService;

    const configMock = {
      get: jest.fn().mockReturnValue('test-fingerprint-secret'),
    } as unknown as ConfigService;

    const telegramMock = {
      notifyNewReport: jest.fn().mockResolvedValue(undefined),
    } as unknown as TelegramNotifierService;

    return {
      service: new ReportsService(prismaMock, configMock, telegramMock),
      prismaMock,
      txMock,
      telegramMock,
    };
  }

  const baseDto: CreateFloodReportDto = {
    ageGroup: '18–25',
    administrativeAreaId: validAreaId,
    areaFloodFrequency: 'Often',
    roadFloodedExperience: 'Yes',
    floodLocation: {
      latitude: 11.5564,
      longitude: 104.9282,
      roadName: '<b>Street 271</b>',
      locationDescription: 'Near market',
      floodFrequency: 'Every year',
    },
    floodDateType: 'exact',
    floodDate: '2026-10-12',
    floodTimePeriod: 'Evening',
    floodDepth: 'Knee level',
    floodDuration: '1–3 hours',
    appInterest: 'Yes, definitely',
  };

  it('rejects submissions when honeypot field is populated', async () => {
    const { service } = createService();
    await expect(
      service.createPublicReport({ ...baseDto, website: 'http://spam.example' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects unknown administrativeAreaId', async () => {
    const { service } = createService({ areaFound: false });
    await expect(service.createPublicReport(baseDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects administrative areas outside Phnom Penh while province is locked', async () => {
    const { service } = createService({ province: 'Kandal' });
    await expect(service.createPublicReport(baseDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects duplicate submissions within window', async () => {
    const { service } = createService({ exactDuplicate: true });
    await expect(service.createPublicReport(baseDto)).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects nearby PostGIS spatial duplicate within window', async () => {
    const { service } = createService({ nearbyDuplicate: true });
    await expect(service.createPublicReport(baseDto)).rejects.toThrow(
      ConflictException,
    );
  });

  it('creates report and inserts PostGIS geography point transactionally', async () => {
    const { service, txMock } = createService();
    const result = await service.createPublicReport(baseDto);

    expect(result).toEqual({
      id: '22222222-2222-4222-8222-222222222222',
      submittedAt: '2026-12-20T10:00:00.000Z',
      verificationStatus: 'Pending',
    });
    expect(txMock.floodReport.create).toHaveBeenCalledTimes(1);
    expect(txMock.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it('saves observed floodLocation and timing in Pathway 2 when roadFloodedExperience is No', async () => {
    const { service, txMock } = createService();
    const result = await service.createPublicReport({
      ageGroup: '26–35',
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Sometimes',
      roadFloodedExperience: 'No',
      floodLocation: {
        latitude: 11.5564,
        longitude: 104.9282,
        roadName: 'Street 63',
        floodFrequency: 'Every few years',
      },
      floodDateType: 'estimated',
      floodMonths: ['2026-09', '2026-10'],
      floodTimePeriod: 'Afternoon',
      appInterest: 'Probably yes',
      appFeedback: 'Helpful for rainy season',
    });

    expect(result.verificationStatus).toBe('Pending');
    expect(txMock.floodReport.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ageGroup: '26–35',
          floodDateType: 'estimated',
          floodMonths: ['2026-09', '2026-10'],
          floodTimePeriod: 'Afternoon',
          appInterest: 'Probably yes',
          appFeedback: 'Helpful for rainy season',
        }),
      }),
    );
    expect(txMock.$executeRaw).toHaveBeenCalledTimes(1);
  });
});
