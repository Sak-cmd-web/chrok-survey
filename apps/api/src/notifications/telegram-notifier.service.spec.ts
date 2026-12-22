import { ConfigService } from '@nestjs/config';
import { TelegramNotifierService } from './telegram-notifier.service';

describe('TelegramNotifierService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('escapes HTML characters in user-submitted road names and descriptions', () => {
    const config = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;
    const service = new TelegramNotifierService(config);

    const msg = service.formatReportMessage({
      id: '22222222-2222-4222-8222-222222222222',
      submittedAt: new Date('2026-12-21T02:00:00.000Z'),
      ageGroup: '18–25',
      administrativeArea: {
        province: 'Phnom Penh',
        district: 'Chamkar Mon',
        commune: 'Tonle Basak',
      },
      areaFloodFrequency: 'Often',
      roadFloodedExperience: 'Yes',
      floodLocation: {
        latitude: 11.5564,
        longitude: 104.9282,
        roadName: '<script>alert(1)</script> & Street 271',
        locationDescription: 'Near <Market>',
        floodFrequency: 'Every year',
      },
      floodDateType: 'estimated',
      floodMonths: ['2026-09', '2026-10'],
      floodTimePeriod: 'Evening',
      floodDepth: 'Knee level',
      floodDuration: '1–3 hours',
      otherFloodLocation: {
        latitude: 11.56,
        longitude: 104.92,
        roadName: 'Street 63',
        floodFrequency: 'Every rainy season',
      },
      appInterest: 'Yes, definitely',
      appFeedback: 'Super useful <App>',
    });

    expect(msg).not.toContain('<script>');
    expect(msg).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; Street 271');
    expect(msg).toContain('Near &lt;Market&gt;');
    expect(msg).toContain('Q01 Age Group:</b> 18–25');
    expect(msg).toContain('Road Flood Frequency:</b> Every year');
    expect(msg).toContain('Q06 Flood Month:</b> 2026-09, 2026-10');
    expect(msg).toContain('Q10 Other Flooded Road:');
    expect(msg).toContain('Other Road Flood Frequency:</b> Every rainy season');
    expect(msg).toContain('App Interest:</b> Yes, definitely');
    expect(msg).toContain('App Feedback:</b> Super useful &lt;App&gt;');
  });

  it('skips sending when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is missing', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const config = {
      get: jest.fn().mockReturnValue(''),
    } as unknown as ConfigService;
    const service = new TelegramNotifierService(config);

    await service.notifyNewReport({
      id: '22222222-2222-4222-8222-222222222222',
      submittedAt: new Date('2026-12-21T02:00:00.000Z'),
      administrativeArea: {
        province: 'Phnom Penh',
        district: 'Chamkar Mon',
        commune: 'Tonle Basak',
      },
      areaFloodFrequency: 'Rarely',
      roadFloodedExperience: 'No',
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts formatted message to Telegram sendMessage API and catches network errors gracefully', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue({ ok: true, status: 200 } as Response);
    global.fetch = fetchMock as unknown as typeof fetch;

    const config = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') return '123456:TEST_TOKEN';
        if (key === 'TELEGRAM_CHAT_ID') return '-100999888';
        return undefined;
      }),
    } as unknown as ConfigService;

    const service = new TelegramNotifierService(config);
    await service.notifyNewReport({
      id: '22222222-2222-4222-8222-222222222222',
      submittedAt: new Date('2026-12-21T02:00:00.000Z'),
      administrativeArea: {
        province: 'Phnom Penh',
        district: 'Chamkar Mon',
        commune: 'Tonle Basak',
      },
      areaFloodFrequency: 'Often',
      roadFloodedExperience: 'No',
      floodLocation: null,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.telegram.org/bot123456:TEST_TOKEN/sendMessage');
    expect(JSON.parse(options.body as string)).toMatchObject({
      chat_id: '-100999888',
      parse_mode: 'HTML',
    });
  });
});
