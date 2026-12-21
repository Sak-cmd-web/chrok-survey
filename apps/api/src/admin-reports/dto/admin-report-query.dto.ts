import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AREA_FLOOD_FREQUENCY_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
} from '@plov-chrok/shared';
import type {
  AreaFloodFrequency,
  FloodDepth,
  VerificationStatus,
} from '@plov-chrok/shared';

export class AdminReportQueryDto {
  @IsOptional()
  @IsIn(VERIFICATION_STATUS_OPTIONS)
  status?: VerificationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  district?: string;

  @IsOptional()
  @IsIn(AREA_FLOOD_FREQUENCY_OPTIONS)
  areaFloodFrequency?: AreaFloodFrequency;

  @IsOptional()
  @IsIn(FLOOD_DEPTH_OPTIONS)
  floodDepth?: FloodDepth;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateFrom must use YYYY-MM-DD format',
  })
  dateFrom?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateTo must use YYYY-MM-DD format',
  })
  dateTo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}
