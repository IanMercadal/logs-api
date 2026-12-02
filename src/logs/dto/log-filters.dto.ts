import { Transform, Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

// Solo fechas ISO (2026-12-02 o 2026-12-02T10:00:00Z); el resto da 400.
const toDate = ({ value }: { value: unknown }): Date =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value)
    ? new Date(value)
    : new Date(NaN);

/** Filtros de lectura. No incluye `app`: a cada app se la fija su API key. */
export class LogFiltersDto {
  @IsOptional()
  @IsString()
  userId?: string;

  /** Prefijo: "product." o "product.update" */
  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  entity?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  @Transform(toDate)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Transform(toDate)
  @IsDate()
  to?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
