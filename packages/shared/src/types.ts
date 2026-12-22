import type {
  AdminRole,
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  RoadFloodFrequency,
  VerificationStatus,
} from './constants';

export interface AdministrativeAreaDto {
  id: string;
  province: string;
  district: string;
  commune: string;
}

export interface FloodLocationDto {
  id: string;
  latitude: number;
  longitude: number;
  roadName: string | null;
  locationDescription: string | null;
  floodFrequency: RoadFloodFrequency | null;
}

export interface DryRoadLocationDto {
  id: string;
  latitude: number;
  longitude: number;
  roadName: string | null;
}

export interface OtherFloodLocationDto {
  id: string;
  latitude: number;
  longitude: number;
  roadName: string | null;
  floodFrequency: RoadFloodFrequency | null;
}

export interface FloodReportDto {
  id: string;
  ageGroup: AgeGroup | null;
  administrativeAreaId: string;
  administrativeArea: AdministrativeAreaDto;
  areaFloodFrequency: AreaFloodFrequency;
  roadFloodedBefore: boolean | null;
  floodDate: string | null;
  floodDateType: FloodDateType | null;
  floodMonths: string[];
  floodTimePeriod: FloodTimePeriod | null;
  floodDepth: FloodDepth | null;
  floodDuration: FloodDuration | null;
  submittedAt: string;
  verificationStatus: VerificationStatus;
  adminNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
  floodLocation: FloodLocationDto | null;
  otherFloodLocation?: OtherFloodLocationDto | null;
  dryRoadLocation: DryRoadLocationDto | null;
  appInterest: AppInterest | null;
  appFeedback: string | null;
}

export interface AdminUserDto {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: string;
}

export interface StatBreakdownItem {
  label: string;
  count: number;
}

export interface DistrictCommuteBreakdownItem {
  province: string;
  district: string;
  yesCount: number;
  noCount: number;
  notSureCount: number;
  totalCount: number;
}

export interface AdminStatsDto {
  total: number;
  pending: number;
  verified: number;
  rejected: number;
  submittedLast7Days: number;
  withFloodLocation: number;
  withOtherFloodLocation: number;
  withDryRoadLocation: number;
  byProvince: Array<{ province: string; count: number }>;
  byDistrict: Array<{ province: string; district: string; count: number }>;
  commuteByDistrict: DistrictCommuteBreakdownItem[];
  byAgeGroup: StatBreakdownItem[];
  byAreaFloodFrequency: StatBreakdownItem[];
  byCommuteExperience: StatBreakdownItem[];
  byRoadFloodFrequency: StatBreakdownItem[];
  byFloodDepth: StatBreakdownItem[];
  byFloodDuration: StatBreakdownItem[];
  byFloodTimePeriod: StatBreakdownItem[];
  byFloodMonth: Array<{ month: number; label: string; count: number }>;
  submissionsLast14Days: Array<{ date: string; count: number }>;
  byAppInterest: StatBreakdownItem[];
}

export interface PaginatedReportsResponse {
  items: FloodReportDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
