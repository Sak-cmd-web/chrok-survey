import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './app.module';
import { SafeHttpExceptionFilter } from './common/http-exception.filter';
import { PrismaService } from './prisma/prisma.service';

describe('API Security & Integration (mocked DB)', () => {
  let app: INestApplication;
  const validAreaId = '11111111-1111-4111-8111-111111111111';
  const adminId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const reportId = '22222222-2222-4222-8222-222222222222';
  let adminHash: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'integration-test-jwt-secret-minimum-32-characters';
    process.env.FINGERPRINT_SECRET = 'integration-test-fingerprint-secret';
    process.env.NODE_ENV = 'test';

    adminHash = await argon2.hash('AdminTestPass!2026', {
      type: argon2.argon2id,
      memoryCost: 16384,
      timeCost: 2,
      parallelism: 1,
    });

    const sampleReport = {
      id: reportId,
      ageGroup: '18–25',
      administrativeAreaId: validAreaId,
      administrativeArea: {
        id: validAreaId,
        province: 'Phnom Penh',
        district: 'Chamkar Mon',
        commune: 'Tonle Basak',
      },
      areaFloodFrequency: 'Often',
      roadFloodedBefore: true,
      floodDate: new Date('2026-10-12T00:00:00.000Z'),
      floodDateType: 'exact',
      floodMonths: ['2026-10'],
      floodTimePeriod: 'Evening',
      floodDepth: 'Knee level',
      floodDuration: '1–3 hours',
      appInterest: 'Yes, definitely',
      appFeedback: null,
      submittedAt: new Date('2026-12-20T10:00:00.000Z'),
      verificationStatus: 'Pending',
      adminNotes: null,
      reviewedAt: null,
      createdAt: new Date('2026-12-20T10:00:00.000Z'),
      floodLocation: {
        id: '33333333-3333-4333-8333-333333333333',
        latitude: 11.5564,
        longitude: 104.9282,
        roadName: 'Norodom Blvd',
        locationDescription: null,
        floodFrequency: 'Every year',
      },
      otherFloodLocation: null,
      dryRoadLocation: null,
    };

    const prismaMock = {
      $connect: jest.fn(),
      $disconnect: jest.fn(),
      $queryRaw: jest.fn().mockResolvedValue([]),
      $executeRaw: jest.fn().mockResolvedValue(1),
      $transaction: jest.fn().mockImplementation(async (cb: (tx: unknown) => unknown) =>
        cb({
          floodReport: {
            create: jest.fn().mockResolvedValue({
              id: reportId,
              submittedAt: new Date('2026-12-20T10:00:00.000Z'),
            }),
            update: jest.fn().mockResolvedValue(sampleReport),
            findUniqueOrThrow: jest.fn().mockResolvedValue({
              ...sampleReport,
              verificationStatus: 'Verified',
            }),
          },
          $executeRaw: jest.fn().mockResolvedValue(1),
        }),
      ),
      administrativeArea: {
        findUnique: jest.fn().mockResolvedValue({
          id: validAreaId,
          province: 'Phnom Penh',
          district: 'Chamkar Mon',
          commune: 'Tonle Basak',
        }),
        findMany: jest.fn().mockResolvedValue([{ province: 'Phnom Penh' }]),
      },
      adminUser: {
        findUnique: jest.fn().mockImplementation(({ where }: { where: { email?: string; id?: string } }) => {
          if (where.email === 'admin@plovchrok.org' || where.id === adminId) {
            return {
              id: adminId,
              email: 'admin@plovchrok.org',
              passwordHash: adminHash,
              role: 'ADMIN',
            };
          }
          return null;
        }),
      },
      floodReport: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(sampleReport),
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([sampleReport]),
      },
      floodLocation: { count: jest.fn().mockResolvedValue(1) },
      dryRoadLocation: { count: jest.fn().mockResolvedValue(0) },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
      }),
    );
    app.useGlobalFilters(new SafeHttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks unauthenticated access to admin endpoints', async () => {
    await request(app.getHttpServer()).get('/api/admin/reports').expect(401);
    await request(app.getHttpServer()).get('/api/admin/reports/stats').expect(401);
    await request(app.getHttpServer())
      .get('/api/admin/reports/export/csv')
      .expect(401);
  });

  it('rejects out-of-Cambodia coordinates and unexpected fields on public POST /api/reports', async () => {
    await request(app.getHttpServer())
      .post('/api/reports')
      .send({
        ageGroup: '26–35',
        administrativeAreaId: validAreaId,
        areaFloodFrequency: 'Often',
        roadFloodedExperience: 'Yes',
        floodLocation: { latitude: 48.85, longitude: 2.35, floodFrequency: 'Every year' },
        floodDateType: 'not_sure',
        floodTimePeriod: 'Morning',
        floodDepth: 'Knee level',
        floodDuration: '1–3 hours',
        appInterest: 'Yes, definitely',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/reports')
      .send({
        ageGroup: '26–35',
        administrativeAreaId: validAreaId,
        areaFloodFrequency: 'Rarely',
        roadFloodedExperience: 'No',
        appInterest: 'Not sure',
        verificationStatus: 'Verified', // non-whitelisted field must be rejected
      })
      .expect(400);
  });

  it('accepts a valid public report submission', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/reports')
      .send({
        ageGroup: '18–25',
        administrativeAreaId: validAreaId,
        areaFloodFrequency: 'Often',
        roadFloodedExperience: 'Yes',
        floodLocation: {
          latitude: 11.5564,
          longitude: 104.9282,
          roadName: 'Norodom Blvd',
          floodFrequency: 'Every year',
        },
        floodDateType: 'exact',
        floodDate: '2026-10-12',
        floodTimePeriod: 'Evening',
        floodDepth: 'Knee level',
        floodDuration: '1–3 hours',
        appInterest: 'Yes, definitely',
      })
      .expect(201);

    expect(res.body.verificationStatus).toBe('Pending');
    expect(res.body.id).toBe(reportId);
  });

  it('authenticates admin via HttpOnly cookie and allows verification & CSV export', async () => {
    const agent = request.agent(app.getHttpServer());

    const loginRes = await agent
      .post('/api/admin/auth/login')
      .send({
        email: 'admin@plovchrok.org',
        password: 'AdminTestPass!2026',
      })
      .expect(200);

    expect(loginRes.body.user.email).toBe('admin@plovchrok.org');
    expect(loginRes.body.token).toBeUndefined();
    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.includes('HttpOnly'))).toBe(true);

    const listRes = await agent.get('/api/admin/reports').expect(200);
    expect(listRes.body.items).toHaveLength(1);

    const patchRes = await agent
      .patch(`/api/admin/reports/${reportId}`)
      .send({ verificationStatus: 'Verified' })
      .expect(200);
    expect(patchRes.body.verificationStatus).toBe('Verified');

    const csvRes = await agent
      .get('/api/admin/reports/export/csv')
      .expect(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Norodom Blvd');
  });
});
