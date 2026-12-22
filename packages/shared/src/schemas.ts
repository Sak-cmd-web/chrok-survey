import { z } from 'zod';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  CAMBODIA_BOUNDS,
  FLOOD_DATE_TYPE_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  MAX_ADMIN_NOTES_LENGTH,
  MAX_APP_FEEDBACK_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  ROAD_FLOODED_EXPERIENCE_OPTIONS,
  ROAD_FLOOD_FREQUENCY_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
} from './constants';

const optionalTrimmedText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Must be ${maxLength} characters or fewer`)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined));

export const cambodiaCoordinateSchema = z.object({
  latitude: z
    .number({ invalid_type_error: 'Please select a valid latitude on the map' })
    .min(CAMBODIA_BOUNDS.minLat, 'Selected location must be inside Cambodia')
    .max(CAMBODIA_BOUNDS.maxLat, 'Selected location must be inside Cambodia'),
  longitude: z
    .number({ invalid_type_error: 'Please select a valid longitude on the map' })
    .min(CAMBODIA_BOUNDS.minLng, 'Selected location must be inside Cambodia')
    .max(CAMBODIA_BOUNDS.maxLng, 'Selected location must be inside Cambodia'),
});

export const floodLocationInputSchema = cambodiaCoordinateSchema.extend({
  roadName: optionalTrimmedText(MAX_ROAD_NAME_LENGTH),
  locationDescription: optionalTrimmedText(MAX_LOCATION_DESCRIPTION_LENGTH),
  floodFrequency: z.enum(ROAD_FLOOD_FREQUENCY_OPTIONS).optional(),
});

export const dryRoadLocationInputSchema = cambodiaCoordinateSchema.extend({
  roadName: optionalTrimmedText(MAX_ROAD_NAME_LENGTH),
});

export const otherFloodLocationInputSchema = cambodiaCoordinateSchema.extend({
  roadName: optionalTrimmedText(MAX_ROAD_NAME_LENGTH),
  floodFrequency: z.enum(ROAD_FLOOD_FREQUENCY_OPTIONS).optional(),
});

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date (YYYY-MM-DD)')
  .refine((val) => {
    const parsed = new Date(`${val}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) return false;
    const [y, m, d] = val.split('-').map(Number);
    if (
      parsed.getUTCFullYear() !== y ||
      parsed.getUTCMonth() + 1 !== m ||
      parsed.getUTCDate() !== d
    ) {
      return false;
    }
    const today = new Date();
    today.setUTCHours(23, 59, 59, 999);
    return parsed <= today;
  }, 'Flood date cannot be in the future');

export const monthStringSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Please choose a valid month (YYYY-MM)')
  .refine((val) => {
    const [y, m] = val.split('-').map(Number);
    const nowIct = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const currentYear = nowIct.getUTCFullYear();
    const currentMonth = nowIct.getUTCMonth() + 1;
    return y < currentYear || (y === currentYear && m <= currentMonth);
  }, 'Flood month cannot be in the future');

export const publicFloodReportSchema = z
  .object({
    ageGroup: z.enum(AGE_GROUP_OPTIONS, {
      errorMap: () => ({ message: 'Please select your age group' }),
    }),
    administrativeAreaId: z.string().uuid('Please select your Province, District, and Commune'),
    areaFloodFrequency: z.enum(AREA_FLOOD_FREQUENCY_OPTIONS, {
      errorMap: () => ({ message: 'Please tell us how often your area floods' }),
    }),
    roadFloodedExperience: z.enum(ROAD_FLOODED_EXPERIENCE_OPTIONS, {
      errorMap: () => ({
        message: 'Please select whether the road you use to commute every day has flooded',
      }),
    }),
    floodLocation: floodLocationInputSchema.optional(),
    floodDateType: z.enum(FLOOD_DATE_TYPE_OPTIONS).optional(),
    floodDate: dateStringSchema.optional(),
    floodMonths: z.array(monthStringSchema).max(60).optional(),
    floodTimePeriod: z.enum(FLOOD_TIME_PERIOD_OPTIONS).optional(),
    floodDepth: z.enum(FLOOD_DEPTH_OPTIONS).optional(),
    floodDuration: z.enum(FLOOD_DURATION_OPTIONS).optional(),
    otherFloodLocation: otherFloodLocationInputSchema.optional(),
    dryRoadLocation: dryRoadLocationInputSchema.optional(),
    appInterest: z.enum(APP_INTEREST_OPTIONS, {
      errorMap: () => ({
        message: 'Please tell us whether you would use a flood report app',
      }),
    }),
    appFeedback: optionalTrimmedText(MAX_APP_FEEDBACK_LENGTH),
    // Honeypot anti-spam field (must remain empty)
    website: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.roadFloodedExperience === 'Yes') {
      if (!data.floodLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodLocation'],
          message: 'Please select and confirm the flooded road on the map',
        });
      }
      if (!data.floodDateType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodDateType'],
          message: 'Please tell us when the flooding happened or select Not sure',
        });
      }
      if (
        (data.floodDateType === 'exact' || data.floodDateType === 'estimated') &&
        !data.floodDate &&
        (!data.floodMonths || data.floodMonths.length === 0)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodMonths'],
          message: 'Please select at least one month or choose Not sure',
        });
      }
      if (!data.floodTimePeriod) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodTimePeriod'],
          message: 'Please select around what time the flooding started',
        });
      }
      if (!data.floodDepth) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodDepth'],
          message: 'Please select how deep the floodwater was',
        });
      }
      if (!data.floodDuration) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['floodDuration'],
          message: 'Please select how long the water took to go away',
        });
      }
    }
    if (data.floodLocation && !data.floodLocation.floodFrequency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['floodLocation', 'floodFrequency'],
        message: 'Please select how often this road floods',
      });
    }
    if (data.otherFloodLocation && !data.otherFloodLocation.floodFrequency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['otherFloodLocation', 'floodFrequency'],
        message: 'Please select how often the other flooded road floods',
      });
    }
  });

export type PublicFloodReportInput = z.infer<typeof publicFloodReportSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const adminUpdateReportSchema = z.object({
  ageGroup: z.enum(AGE_GROUP_OPTIONS).nullable().optional(),
  administrativeAreaId: z.string().uuid().optional(),
  areaFloodFrequency: z.enum(AREA_FLOOD_FREQUENCY_OPTIONS).optional(),
  roadFloodedExperience: z.enum(ROAD_FLOODED_EXPERIENCE_OPTIONS).optional(),
  floodDateType: z.enum(FLOOD_DATE_TYPE_OPTIONS).nullable().optional(),
  floodDate: dateStringSchema.nullable().optional(),
  floodMonths: z.array(monthStringSchema).max(60).optional(),
  floodTimePeriod: z.enum(FLOOD_TIME_PERIOD_OPTIONS).nullable().optional(),
  floodDepth: z.enum(FLOOD_DEPTH_OPTIONS).nullable().optional(),
  floodDuration: z.enum(FLOOD_DURATION_OPTIONS).nullable().optional(),
  verificationStatus: z.enum(VERIFICATION_STATUS_OPTIONS).optional(),
  adminNotes: z.string().trim().max(MAX_ADMIN_NOTES_LENGTH).nullable().optional(),
  floodLocation: floodLocationInputSchema.nullable().optional(),
  dryRoadLocation: dryRoadLocationInputSchema.nullable().optional(),
  appInterest: z.enum(APP_INTEREST_OPTIONS).nullable().optional(),
  appFeedback: z.string().trim().max(MAX_APP_FEEDBACK_LENGTH).nullable().optional(),
});

export type AdminUpdateReportInput = z.infer<typeof adminUpdateReportSchema>;
