import type {
  AdminRole,
  AgeGroup,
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
}

export interface AdminUserDto {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: string;
}

export interface AdminStatsDto {
  total: number;
  pending: number;
  verified: number;
  rejected: number;
  withFloodLocation: number;
  withDryRoadLocation: number;
  byProvince: Array<{ province: string; count: number }>;
}

export interface PaginatedReportsResponse {
  items: FloodReportDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
