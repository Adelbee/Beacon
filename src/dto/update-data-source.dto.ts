import { IsString, IsObject, IsOptional } from 'class-validator';

export class UpdateDataSourceDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsObject()
  @IsOptional()
  authConfig?: Record<string, any>;

  @IsObject()
  @IsOptional()
  schemaMapping?: Record<string, any>;

  @IsObject()
  @IsOptional()
  syncConfig?: Record<string, any>;

  @IsString()
  @IsOptional()
  status?: string;
}
