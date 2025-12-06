import { IsString, IsObject, IsOptional } from 'class-validator';

export class CreateDataSourceDto {
  @IsString()
  name!: string;

  @IsString()
  type!: string;

  @IsObject()
  authConfig!: Record<string, any>;

  @IsObject()
  schemaMapping!: Record<string, any>;

  @IsObject()
  @IsOptional()
  syncConfig?: Record<string, any>;

  @IsString()
  userId!: string;
}
