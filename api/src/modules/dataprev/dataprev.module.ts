import { Module } from '@nestjs/common';
import { DataprevService } from './dataprev.service';

@Module({
  providers: [DataprevService],
  exports: [DataprevService],
})
export class DataprevModule {}
