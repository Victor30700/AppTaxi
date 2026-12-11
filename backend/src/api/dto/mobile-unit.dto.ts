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

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    nullable: true,
    description:
      'Número inicial del rango del grupo (ej. 0 para Grupo A: 00-17). Debe enviarse junto con rangeEnd.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeStart?: number | null;

  @ApiPropertyOptional({
    example: 17,
    minimum: 0,
    nullable: true,
    description:
      'Número final inclusive del rango del grupo (ej. 17 para Grupo A: 00-17). Debe ser >= rangeStart.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeEnd?: number | null;
}

export class UpdateMobileGroupDto {
  @ApiPropertyOptional({ example: 'Grupo A' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    nullable: true,
    description:
      'Número inicial del rango (enviar null junto con rangeEnd: null para quitar el rango).',
  })
  @IsOptional()
  @Transform(({ value }) => (value === null ? null : Number(value)))
  @IsInt()
  @Min(0)
  rangeStart?: number | null;

  @ApiPropertyOptional({
    example: 17,
    minimum: 0,
    nullable: true,
    description:
      'Número final inclusive del rango (enviar null junto con rangeStart: null para quitar el rango).',
  })
  @IsOptional()
  @Transform(({ value }) => (value === null ? null : Number(value)))
  @IsInt()
  @Min(0)
  rangeEnd?: number | null;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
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

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'ID opcional del grupo (mobile_groups.id). Si el grupo tiene rango configurado y no se envía from/to, se usa automáticamente su rango.',
  })
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @ApiPropertyOptional({ example: 0, default: 1, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  from?: number;

  @ApiPropertyOptional({ example: 17, default: 100, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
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
    description:
      'true si el conductor es el propietario; false si pertenece a un socio externo (ownerPartnerId) o a otro conductor registrado (ownerDriverId)',
  })
  @IsBoolean()
  driverIsOwner!: boolean;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'ID de socio externo (partners.id) cuando driverIsOwner=false y el dueño NO es conductor. Mutuamente excluyente con ownerDriverId.',
  })
  @IsOptional()
  @IsUUID()
  ownerPartnerId?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'ID de conductor propietario (users.id) cuando driverIsOwner=false y el dueño es otro conductor registrado. Mutuamente excluyente con ownerPartnerId.',
  })
  @IsOptional()
  @IsUUID()
  ownerDriverId?: string | null;

  @ApiProperty({ example: '2026-11-30', description: 'Fecha de ingreso (YYYY-MM-DD)' })
  @IsDateString()
  entryDate!: string;

  @ApiProperty({ enum: PartnerAffiliateType, example: PartnerAffiliateType.SOCIO })
  @IsEnum(PartnerAffiliateType)
  affiliateType!: PartnerAffiliateType;

  @ApiPropertyOptional({
    example: 'Asignación inicial de vehículo al móvil #15',
    description:
      'Motivo opcional para el registro automático en el kardex de vehículos. Si se omite, se genera un motivo por defecto.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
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

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'ID de socio externo propietario (partners.id). Mutuamente excluyente con ownerDriverId.',
  })
  @IsOptional()
  @IsUUID()
  ownerPartnerId?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'ID de conductor propietario (users.id). Mutuamente excluyente con ownerPartnerId.',
  })
  @IsOptional()
  @IsUUID()
  ownerDriverId?: string | null;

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

  @ApiPropertyOptional({
    type: Boolean,
    default: false,
    description:
      'Solo aplica cuando cambia vehicleId: true registra un reemplazo temporal conservando el vehículo principal; false (por defecto) realiza un cambio definitivo actualizando el vehículo principal.',
  })
  @IsOptional()
  @IsBoolean()
  isTemporaryVehicleReplacement?: boolean;

  @ApiPropertyOptional({
    example: 'Vehículo principal en mantenimiento mecánico',
    description:
      'Motivo opcional para el registro automático en el kardex de vehículos. Si se omite, se genera un motivo por defecto según la acción realizada.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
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
    description: 'Búsqueda únicamente por número de móvil, placa o CI del conductor',
    example: '15',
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
