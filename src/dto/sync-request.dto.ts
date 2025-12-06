import { IsDate, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class SyncRequestDto {
  @Type(() => Date)
  @IsDate()
  startDate!: Date;

  @Type(() => Date)
  @IsDate()
  endDate!: Date;

  @IsOptional()
  priority?: number;
}
