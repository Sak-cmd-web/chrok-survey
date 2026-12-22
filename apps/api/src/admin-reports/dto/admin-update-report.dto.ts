import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  FLOOD_DATE_TYPE_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  MAX_ADMIN_NOTES_LENGTH,
  MAX_APP_FEEDBACK_LENGTH,
  ROAD_FLOODED_EXPERIENCE_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
} from '@plov-chrok/shared';
import type {
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  RoadFloodedExperience,
  VerificationStatus,
} from '@plov-chrok/shared';
import { IsValidPastOrPresentDate } from '../../common/validators/is-not-future-date.validator';
import {
  DryRoadLocationDto,
  FloodLocationDto,
} from '../../reports/dto/create-flood-report.dto';

export class AdminUpdateReportDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(AGE_GROUP_OPTIONS)
  ageGroup?: AgeGroup | null;

  @IsOptional()
  @IsUUID('4')
  administrativeAreaId?: string;

  @IsOptional()
  @IsIn(AREA_FLOOD_FREQUENCY_OPTIONS)
  areaFloodFrequency?: AreaFloodFrequency;

  @IsOptional()
  @IsIn(ROAD_FLOODED_EXPERIENCE_OPTIONS)
  roadFloodedExperience?: RoadFloodedExperience;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(FLOOD_DATE_TYPE_OPTIONS)
  floodDateType?: FloodDateType | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsValidPastOrPresentDate()
  floodDate?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @IsString({ each: true })
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { each: true })
  floodMonths?: string[];

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(FLOOD_TIME_PERIOD_OPTIONS)
  floodTimePeriod?: FloodTimePeriod | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(FLOOD_DEPTH_OPTIONS)
  floodDepth?: FloodDepth | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(FLOOD_DURATION_OPTIONS)
  floodDuration?: FloodDuration | null;

  @IsOptional()
  @IsIn(VERIFICATION_STATUS_OPTIONS)
  verificationStatus?: VerificationStatus;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(MAX_ADMIN_NOTES_LENGTH)
  adminNotes?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @ValidateNested()
  @Type(() => FloodLocationDto)
  floodLocation?: FloodLocationDto | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @ValidateNested()
  @Type(() => DryRoadLocationDto)
  dryRoadLocation?: DryRoadLocationDto | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(APP_INTEREST_OPTIONS)
  appInterest?: AppInterest | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(MAX_APP_FEEDBACK_LENGTH)
  appFeedback?: string | null;
}
