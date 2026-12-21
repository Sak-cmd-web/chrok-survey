import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { publicFloodReportSchema } from './schemas';

describe('publicFloodReportSchema', () => {
  const validAreaId = '11111111-1111-4111-8111-111111111111';

  it('accepts a minimal report when road has not flooded before', () => {
    const parsed = publicFloodReportSchema.safeParse({
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Rarely',
      roadFloodedExperience: 'No',
    });
    assert.equal(parsed.success, true);
  });

  it('accepts Pathway 2 report with an observed flooded road when commute road never flooded', () => {
    const parsed = publicFloodReportSchema.safeParse({
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Sometimes',
      roadFloodedExperience: 'No',
      floodLocation: {
        latitude: 11.5564,
        longitude: 104.9282,
        roadName: 'Street 63',
      },
    });
    assert.equal(parsed.success, true);
  });

  it('requires flood incident details when roadFloodedExperience is Yes', () => {
    const parsed = publicFloodReportSchema.safeParse({
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Often',
      roadFloodedExperience: 'Yes',
    });
    assert.equal(parsed.success, false);
  });

  it('rejects coordinates outside Cambodia', () => {
    const parsed = publicFloodReportSchema.safeParse({
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Often',
      roadFloodedExperience: 'Yes',
      floodLocation: { latitude: 1.35, longitude: 103.81 },
      floodDateType: 'not_sure',
      floodTimePeriod: 'Morning',
      floodDepth: 'Knee level',
      floodDuration: '1–3 hours',
    });
    assert.equal(parsed.success, false);
  });

  it('accepts full valid flooded road report inside Cambodia', () => {
    const parsed = publicFloodReportSchema.safeParse({
      administrativeAreaId: validAreaId,
      areaFloodFrequency: 'Often',
      roadFloodedExperience: 'Yes',
      floodLocation: {
        latitude: 11.5564,
        longitude: 104.9282,
        roadName: 'Street 271',
        locationDescription: 'Near market entrance',
      },
      floodDateType: 'estimated',
      floodDate: '2025-10-15',
      floodTimePeriod: 'Evening',
      floodDepth: 'Motorcycle exhaust level',
      floodDuration: '3–6 hours',
      dryRoadLocation: {
        latitude: 11.561,
        longitude: 104.925,
        roadName: 'Monivong Blvd',
      },
    });
    assert.equal(parsed.success, true);
  });
});
