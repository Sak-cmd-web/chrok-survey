import { Module } from '@nestjs/common';
import { AdministrativeAreasController } from './administrative-areas.controller';
import { AdministrativeAreasService } from './administrative-areas.service';

@Module({
  controllers: [AdministrativeAreasController],
  providers: [AdministrativeAreasService],
  exports: [AdministrativeAreasService],
})
export class AdministrativeAreasModule {}
