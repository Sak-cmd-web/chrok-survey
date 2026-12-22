export const CAMBODIA_BOUNDS = {
  minLat: 9.8,
  maxLat: 14.8,
  minLng: 102.2,
  maxLng: 107.7,
  centerLat: 12.5657,
  centerLng: 104.991,
  defaultZoom: 7,
} as const;

export const AGE_GROUP_OPTIONS = [
  'Under 18',
  '18–25',
  '26–35',
  '36–50',
  '51+',
  'Prefer not to say',
] as const;

export type AgeGroup = (typeof AGE_GROUP_OPTIONS)[number];

export const AREA_FLOOD_FREQUENCY_OPTIONS = [
  'Often',
  'Sometimes',
  'Rarely',
  'Never',
  'Not sure',
] as const;

export type AreaFloodFrequency = (typeof AREA_FLOOD_FREQUENCY_OPTIONS)[number];

export const ROAD_FLOOD_FREQUENCY_OPTIONS = [
  'Several times a year',
  'Every rainy season',
  'Every year',
  'Every few years',
  'Only once',
  'Not sure',
] as const;

export type RoadFloodFrequency = (typeof ROAD_FLOOD_FREQUENCY_OPTIONS)[number];

export const ROAD_FLOODED_EXPERIENCE_OPTIONS = [
  'Yes',
  'No',
  'Not sure',
] as const;

export type RoadFloodedExperience = (typeof ROAD_FLOODED_EXPERIENCE_OPTIONS)[number];

export const FLOOD_DATE_TYPE_OPTIONS = [
  'exact',
  'estimated',
  'not_sure',
] as const;

export type FloodDateType = (typeof FLOOD_DATE_TYPE_OPTIONS)[number];

export const FLOOD_TIME_PERIOD_OPTIONS = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Not sure',
] as const;

export type FloodTimePeriod = (typeof FLOOD_TIME_PERIOD_OPTIONS)[number];

export const FLOOD_DEPTH_OPTIONS = [
  'Ankle level',
  'Motorcycle wheel hub level',
  'Motorcycle exhaust level',
  'Knee level',
  'Motorcycle seat level',
  'Higher than motorcycle seat',
  'Not sure',
] as const;

export type FloodDepth = (typeof FLOOD_DEPTH_OPTIONS)[number];

export const FLOOD_DURATION_OPTIONS = [
  'Less than 30 minutes',
  '30 minutes – 1 hour',
  '1–3 hours',
  '3–6 hours',
  '6–12 hours',
  'More than 12 hours',
  'Not sure',
] as const;

export type FloodDuration = (typeof FLOOD_DURATION_OPTIONS)[number];

export const VERIFICATION_STATUS_OPTIONS = [
  'Pending',
  'Verified',
  'Rejected',
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUS_OPTIONS)[number];

export const APP_INTEREST_OPTIONS = [
  'Yes, definitely',
  'Probably yes',
  'Not sure',
  'Probably not',
  'No',
] as const;

export type AppInterest = (typeof APP_INTEREST_OPTIONS)[number];

export const ADMIN_ROLE_OPTIONS = ['ADMIN', 'SUPER_ADMIN'] as const;
export type AdminRole = (typeof ADMIN_ROLE_OPTIONS)[number];

export const MAX_ROAD_NAME_LENGTH = 160;
export const MAX_LOCATION_DESCRIPTION_LENGTH = 500;
export const MAX_APP_FEEDBACK_LENGTH = 500;
export const MAX_ADMIN_NOTES_LENGTH = 1000;

/**
 * Approximate provincial center coordinates in Cambodia so the map
 * can smoothly pan when a respondent selects a province.
 */
export const CAMBODIA_PROVINCE_CENTERS: Record<string, { lat: number; lng: number; zoom: number }> = {
  'Banteay Meanchey': { lat: 13.7532, lng: 102.9896, zoom: 10 },
  'Battambang': { lat: 13.0957, lng: 103.2022, zoom: 10 },
  'Kampong Cham': { lat: 11.9934, lng: 105.4635, zoom: 10 },
  'Kampong Chhnang': { lat: 12.25, lng: 104.6667, zoom: 10 },
  'Kampong Speu': { lat: 11.4533, lng: 104.5208, zoom: 10 },
  'Kampong Thom': { lat: 12.7111, lng: 104.8887, zoom: 10 },
  'Kampot': { lat: 10.6104, lng: 104.1814, zoom: 10 },
  'Kandal': { lat: 11.2237, lng: 105.1259, zoom: 10 },
  'Koh Kong': { lat: 11.6153, lng: 102.9838, zoom: 10 },
  'Kratie': { lat: 12.4881, lng: 106.0188, zoom: 10 },
  'Mondul Kiri': { lat: 12.4558, lng: 107.1881, zoom: 10 },
  'Phnom Penh': { lat: 11.5564, lng: 104.9282, zoom: 12 },
  'Preah Vihear': { lat: 13.8073, lng: 104.9805, zoom: 10 },
  'Prey Veng': { lat: 11.4868, lng: 105.3253, zoom: 10 },
  'Pursat': { lat: 12.5388, lng: 103.9192, zoom: 10 },
  'Ratanak Kiri': { lat: 13.7394, lng: 106.9873, zoom: 10 },
  'Siemreap': { lat: 13.3633, lng: 103.8564, zoom: 11 },
  'Preah Sihanouk': { lat: 10.6275, lng: 103.5221, zoom: 11 },
  'Sihanoukville': { lat: 10.6275, lng: 103.5221, zoom: 11 },
  'Stung Treng': { lat: 13.5259, lng: 105.9683, zoom: 10 },
  'Svay Rieng': { lat: 11.0879, lng: 105.7993, zoom: 10 },
  'Takeo': { lat: 10.9908, lng: 104.785, zoom: 10 },
  'Oddar Meanchey': { lat: 14.161, lng: 103.8216, zoom: 10 },
  'Otdar Meanchey': { lat: 14.161, lng: 103.8216, zoom: 10 },
  'Kep': { lat: 10.4829, lng: 104.3167, zoom: 12 },
  'Pailin': { lat: 12.8489, lng: 102.6093, zoom: 11 },
  'Tboung Khmum': { lat: 11.8891, lng: 105.659, zoom: 10 },
};

export function roadFloodedExperienceToBoolean(value: RoadFloodedExperience): boolean | null {
  if (value === 'Yes') return true;
  if (value === 'No') return false;
  return null;
}

export function booleanToRoadFloodedExperience(value: boolean | null): RoadFloodedExperience {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return 'Not sure';
}
