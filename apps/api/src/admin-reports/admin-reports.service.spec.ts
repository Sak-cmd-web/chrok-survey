import { AdminReportsService } from './admin-reports.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('AdminReportsService.getStats', () => {
  it('returns ordered survey breakdowns, 12 flood months, and 14 continuous daily buckets', async () => {
    const queryRawMock = jest
      .fn()
      // 1. byProvince
      .mockResolvedValueOnce([{ province: 'Phnom Penh', count: 5n }])
      // 2. byDistrict
      .mockResolvedValueOnce([
        { province: 'Phnom Penh', district: 'Chamkar Mon', count: 3n },
      ])
      // 3. commuteByDistrict
      .mockResolvedValueOnce([
        {
          province: 'Phnom Penh',
          district: 'Chamkar Mon',
          yes_count: 2n,
          no_count: 1n,
          not_sure_count: 0n,
          total_count: 3n,
        },
      ])
      // 4. ageRows (out of order + null)
      .mockResolvedValueOnce([
        { label: '26–35', count: 2n },
        { label: null, count: 1n },
        { label: '18–25', count: 3n },
      ])
      // 4. areaFreqRows
      .mockResolvedValueOnce([{ label: 'Often', count: 4n }])
      // 5. commuteRows
      .mockResolvedValueOnce([
        { label: 'No', count: 2n },
        { label: 'Yes', count: 4n },
      ])
      // 6. roadFreqRows
      .mockResolvedValueOnce([
        { label: 'Every year', count: 3n },
        { label: 'Every rainy season', count: 2n },
      ])
      // 7. depthRows
      .mockResolvedValueOnce([{ label: 'Knee level', count: 3n }])
      // 8. durationRows
      .mockResolvedValueOnce([{ label: '1–3 hours', count: 2n }])
      // 9. timePeriodRows
      .mockResolvedValueOnce([{ label: 'Evening', count: 4n }])
      // 10. monthRows
      .mockResolvedValueOnce([{ month: 10, count: 4n }])
      // 11. dailyRows
      .mockResolvedValueOnce([])
      // 12. appInterestRows
      .mockResolvedValueOnce([
        { label: 'Yes, definitely', count: 4n },
        { label: null, count: 2n },
      ]);

    const prismaMock = {
      floodReport: {
        count: jest
          .fn()
          .mockResolvedValueOnce(6) // total
          .mockResolvedValueOnce(2) // pending
          .mockResolvedValueOnce(3) // verified
          .mockResolvedValueOnce(1) // rejected
          .mockResolvedValueOnce(5), // submittedLast7Days
      },
      floodLocation: { count: jest.fn().mockResolvedValue(4) },
      otherFloodLocation: { count: jest.fn().mockResolvedValue(2) },
      dryRoadLocation: { count: jest.fn().mockResolvedValue(1) },
      $queryRaw: queryRawMock,
    } as unknown as PrismaService;

    const service = new AdminReportsService(prismaMock);
    const stats = await service.getStats();

    expect(stats.total).toBe(6);
    expect(stats.submittedLast7Days).toBe(5);
    expect(stats.withFloodLocation).toBe(4);
    expect(stats.withOtherFloodLocation).toBe(2);
    expect(stats.byAgeGroup).toEqual([
      { label: '18–25', count: 3 },
      { label: '26–35', count: 2 },
      { label: 'Not recorded', count: 1 },
    ]);
    expect(stats.byCommuteExperience).toEqual([
      { label: 'Yes', count: 4 },
      { label: 'No', count: 2 },
    ]);
    expect(stats.commuteByDistrict).toEqual([
      {
        province: 'Phnom Penh',
        district: 'Chamkar Mon',
        yesCount: 2,
        noCount: 1,
        notSureCount: 0,
        totalCount: 3,
      },
    ]);
    expect(stats.byRoadFloodFrequency).toEqual([
      { label: 'Every rainy season', count: 2 },
      { label: 'Every year', count: 3 },
    ]);
    expect(stats.byFloodMonth).toHaveLength(12);
    expect(stats.byFloodMonth[9]).toEqual({
      month: 10,
      label: 'Oct',
      count: 4,
    });
    expect(stats.submissionsLast14Days).toHaveLength(14);
    expect(stats.byAppInterest).toEqual([
      { label: 'Yes, definitely', count: 4 },
      { label: 'Not recorded', count: 2 },
    ]);
  });
});
