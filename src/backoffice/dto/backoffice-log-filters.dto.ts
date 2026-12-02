import { IsOptional, IsString } from 'class-validator';
import { LogFiltersDto } from '../../logs/dto/log-filters.dto';

export class BackofficeLogFiltersDto extends LogFiltersDto {
  @IsOptional()
  @IsString()
  app?: string;
}
