import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  CAMBODIA_BOUNDS,
  FLOOD_DATE_TYPE_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  MAX_APP_FEEDBACK_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  ROAD_FLOODED_EXPERIENCE_OPTIONS,
  ROAD_FLOOD_FREQUENCY_OPTIONS,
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
  RoadFloodFrequency,
} from '@plov-chrok/shared';
import { IsValidPastOrPresentDate } from '../../common/validators/is-not-future-date.validator';

export class FloodLocationDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Flood location latitude must be a number' })
  @Min(CAMBODIA_BOUNDS.minLat, {
    message: 'Flood location must be within Cambodia',
  })
  @Max(CAMBODIA_BOUNDS.maxLat, {
    message: 'Flood location must be within Cambodia',
  })
  latitude!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'Flood location longitude must be a number' })
  @Min(CAMBODIA_BOUNDS.minLng, {
    message: 'Flood location must be within Cambodia',
  })
  @Max(CAMBODIA_BOUNDS.maxLng, {
    message: 'Flood location must be within Cambodia',
  })
  longitude!: number;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_ROAD_NAME_LENGTH)
  roadName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_LOCATION_DESCRIPTION_LENGTH)
  locationDescription?: string;

  @IsOptional()
  @IsIn(ROAD_FLOOD_FREQUENCY_OPTIONS, {
    message: 'Please select how often this road floods',
  })
  floodFrequency?: RoadFloodFrequency;
}

export class CreateFloodLocationDto extends FloodLocationDto {
  @IsIn(ROAD_FLOOD_FREQUENCY_OPTIONS, {
    message: 'Please select how often this road floods',
  })
  declare floodFrequency: RoadFloodFrequency;
}

export class DryRoadLocationDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Dry road latitude must be a number' })
  @Min(CAMBODIA_BOUNDS.minLat, {
    message: 'Dry road location must be within Cambodia',
  })
  @Max(CAMBODIA_BOUNDS.maxLat, {
    message: 'Dry road location must be within Cambodia',
  })
  latitude!: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'Dry road longitude must be a number' })
  @Min(CAMBODIA_BOUNDS.minLng, {
    message: 'Dry road location must be within Cambodia',
  })
  @Max(CAMBODIA_BOUNDS.maxLng, {
    message: 'Dry road location must be within Cambodia',
  })
  longitude!: number;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_ROAD_NAME_LENGTH)
  roadName?: string;
}

export class OtherFloodLocationDto extends DryRoadLocationDto {
  @IsIn(ROAD_FLOOD_FREQUENCY_OPTIONS, {
    message: 'Please select how often the other flooded road floods',
  })
  floodFrequency!: RoadFloodFrequency;
}

export class CreateFloodReportDto {
  @IsIn(AGE_GROUP_OPTIONS, {
    message: 'Please select a valid age group',
  })
  ageGroup!: AgeGroup;

  @IsUUID('4', { message: 'Please select a valid Cambodian administrative area' })
  administrativeAreaId!: string;

  @IsIn(AREA_FLOOD_FREQUENCY_OPTIONS, {
    message: 'Please select a valid area flood frequency option',
  })
  areaFloodFrequency!: AreaFloodFrequency;

  @IsIn(ROAD_FLOODED_EXPERIENCE_OPTIONS, {
    message: 'Please select Yes, No, or Not sure for road flooding experience',
  })
  roadFloodedExperience!: RoadFloodedExperience;

  @ValidateIf(
    (o: CreateFloodReportDto) =>
      o.roadFloodedExperience === 'Yes' || o.floodLocation !== undefined,
  )
  @ValidateNested()
  @Type(() => CreateFloodLocationDto)
  floodLocation?: CreateFloodLocationDto;

  @ValidateIf(
    (o: CreateFloodReportDto) =>
      o.roadFloodedExperience === 'Yes' ||
      o.floodLocation !== undefined ||
      o.floodDateType !== undefined,
  )
  @IsIn(FLOOD_DATE_TYPE_OPTIONS, {
    message: 'Please select whether the flood date is exact, estimated, or not sure',
  })
  floodDateType?: FloodDateType;

  @ValidateIf(
    (o: CreateFloodReportDto) =>
      (o.roadFloodedExperience === 'Yes' || o.floodLocation !== undefined) &&
      (o.floodDateType === 'exact' || o.floodDateType === 'estimated') &&
      (!o.floodMonths || o.floodMonths.length === 0),
  )
  @IsValidPastOrPresentDate({
    message: 'Please provide a valid flood date that is not in the future',
  })
  floodDate?: string;

  @ValidateIf(
    (o: CreateFloodReportDto) =>
      ((o.roadFloodedExperience === 'Yes' || o.floodLocation !== undefined) &&
        (o.floodDateType === 'exact' || o.floodDateType === 'estimated') &&
        !o.floodDate) ||
      o.floodMonths !== undefined,
  )
  @IsArray({ message: 'Flood months must be a list of months' })
  @ArrayMinSize(1, { message: 'Please select at least one flood month' })
  @ArrayMaxSize(60, { message: 'You can select up to 60 months' })
  @IsString({ each: true })
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    each: true,
    message: 'Each flood month must use YYYY-MM format',
  })
  floodMonths?: string[];

  @ValidateIf(
    (o: CreateFloodReportDto) =>
      o.roadFloodedExperience === 'Yes' ||
      o.floodLocation !== undefined ||
      o.floodTimePeriod !== undefined,
  )
  @IsIn(FLOOD_TIME_PERIOD_OPTIONS, {
    message: 'Please select a valid flood start time period',
  })
  floodTimePeriod?: FloodTimePeriod;

  @ValidateIf((o: CreateFloodReportDto) => o.roadFloodedExperience === 'Yes')
  @IsIn(FLOOD_DEPTH_OPTIONS, {
    message: 'Please select a valid flood depth option',
  })
  floodDepth?: FloodDepth;

  @ValidateIf((o: CreateFloodReportDto) => o.roadFloodedExperience === 'Yes')
  @IsIn(FLOOD_DURATION_OPTIONS, {
    message: 'Please select a valid flood duration option',
  })
  floodDuration?: FloodDuration;

  @IsOptional()
  @ValidateNested()
  @Type(() => OtherFloodLocationDto)
  otherFloodLocation?: OtherFloodLocationDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => DryRoadLocationDto)
  dryRoadLocation?: DryRoadLocationDto;

  @IsIn(APP_INTEREST_OPTIONS, {
    message: 'Please select whether you would use a flood report app',
  })
  appInterest!: AppInterest;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_APP_FEEDBACK_LENGTH)
  appFeedback?: string;

  /**
   * Anti-spam honeypot field. Automated bots filling all inputs will trip validation.
   */
  @IsOptional()
  @IsString()
  @MaxLength(0, { message: 'Invalid submission' })
  website?: string;
}
