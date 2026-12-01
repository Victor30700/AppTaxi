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
  Max,
  Min,
} from 'class-validator';
import { PartnerAffiliateType } from '../../domain/enums/fleet.enum';

export class CreateMobileGroupDto {
  @ApiProperty({ example: 'AA', description: 'Código corto del grupo (ej. A, B, AA)' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiPropertyOptional({ example: 'Grupo AA' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;
}

export class CreateMobileTypeDto {
  @ApiProperty({ example: 'Camioneta' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'Vehículo tipo camioneta 4x4' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class AvailableMobileNumbersQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Obligatorio para ADMIN; automático para BRANCH_ADMIN.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  from?: number;

  @ApiPropertyOptional({ example: 100, default: 100, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  to?: number;
}

export class CreateMobileUnitDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Obligatorio para ADMIN; automático para BRANCH_ADMIN.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: '15', description: 'Número de móvil único en la sucursal' })
  @IsString()
  @IsNotEmpty()
  mobileNumber!: string;

  @ApiProperty({ format: 'uuid', description: 'ID del conductor (users.id)' })
  @IsUUID()
  driverId!: string;

  @ApiProperty({ format: 'uuid', description: 'ID del vehículo disponible (vehicles.id)' })
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ format: 'uuid', description: 'ID del grupo (Grupo A .. Grupo Z)' })
  @IsUUID()
  groupId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'ID del tipo de móvil (Automóvil, Minivan, Carga, Vagoneta)',
  })
  @IsUUID()
  mobileTypeId!: string;

  @ApiProperty({
    example: true,
    description: 'true si el conductor es el propietario; false si pertenece a un socio',
  })
  @IsBoolean()
  driverIsOwner!: boolean;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'Requerido cuando driverIsOwner es false (ID de partners)',
  })
  @IsOptional()
  @IsUUID()
  ownerPartnerId?: string | null;

  @ApiProperty({ example: '2026-11-30', description: 'Fecha de ingreso (YYYY-MM-DD)' })
  @IsDateString()
  entryDate!: string;

  @ApiProperty({ enum: PartnerAffiliateType, example: PartnerAffiliateType.SOCIO })
  @IsEnum(PartnerAffiliateType)
  affiliateType!: PartnerAffiliateType;
}

export class UpdateMobileUnitDto {
  @ApiPropertyOptional({ example: '16' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  mobileNumber?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  driverId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  mobileTypeId?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  driverIsOwner?: boolean;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  ownerPartnerId?: string | null;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
  entryDate?: string;

  @ApiPropertyOptional({ enum: PartnerAffiliateType })
  @IsOptional()
  @IsEnum(PartnerAffiliateType)
  affiliateType?: PartnerAffiliateType;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'false desactiva el móvil y libera automáticamente el vehículo y conductor',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListMobileUnitsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  mobileTypeId?: string;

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
    description: 'Búsqueda por número de móvil, placa, nombre o CI del conductor',
    example: '15',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
