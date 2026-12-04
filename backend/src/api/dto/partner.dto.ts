import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PartnerAffiliateType } from '../../domain/enums/fleet.enum';

export class RegisterPartnerDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Obligatorio para ADMIN general; para BRANCH_ADMIN se asigna automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: 'Roberto' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ example: 'Vargas Torrico' })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiPropertyOptional({
    description: 'Código telefónico de país (default "+591" para Bolivia)',
    example: '+591',
    default: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message: 'phoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  phoneCountryCode?: string;

  @ApiProperty({
    description: 'Número celular nacional (en Bolivia +591: 8 dígitos iniciando en 5, 6 o 7)',
    example: '71544332',
  })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty({ example: '2024-03-15', description: 'Fecha de ingreso (YYYY-MM-DD)' })
  @IsDateString()
  entryDate!: string;

  @ApiProperty({ enum: PartnerAffiliateType, example: PartnerAffiliateType.SOCIO })
  @IsEnum(PartnerAffiliateType)
  affiliateType!: PartnerAffiliateType;
}

export class UpdatePartnerDto {
  @ApiPropertyOptional({ example: 'Roberto' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Vargas Torrico' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @ApiPropertyOptional({
    description: 'Código telefónico de país (enviar junto con phone; default "+591")',
    example: '+591',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9][0-9]{0,3}$/, {
    message: 'phoneCountryCode debe tener formato internacional válido (ej. +591).',
  })
  phoneCountryCode?: string;

  @ApiPropertyOptional({ example: '71544339' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  phone?: string;

  @ApiPropertyOptional({ example: '2024-03-15' })
  @IsOptional()
  @IsDateString()
  entryDate?: string;

  @ApiPropertyOptional({ enum: PartnerAffiliateType })
  @IsOptional()
  @IsEnum(PartnerAffiliateType)
  affiliateType?: PartnerAffiliateType;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListPartnersQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: PartnerAffiliateType })
  @IsOptional()
  @IsEnum(PartnerAffiliateType)
  affiliateType?: PartnerAffiliateType;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Búsqueda por nombre, apellido o celular (autocomplete de socios)',
    example: 'Roberto',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description: 'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25)',
    example: 25,
    default: 25,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
