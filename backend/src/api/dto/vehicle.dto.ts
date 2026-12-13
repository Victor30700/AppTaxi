import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { VerificationStatus } from '../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../domain/enums/vehicle-status.enum';

export class CreateVehicleBrandDto {
  @ApiProperty({ example: 'Toyota' })
  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class CreateVehicleModelDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  brandId!: string;

  @ApiProperty({ example: 'Corolla' })
  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class ListVehicleModelsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtra modelos por marca seleccionada (cascada Marca -> Modelo)',
  })
  @IsOptional()
  @IsUUID()
  brandId?: string;
}

export class RegisterVehicleDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Obligatorio para ADMIN general; para BRANCH_ADMIN se toma automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({
    format: 'uuid',
    description:
      'ID del modelo de vehículo (la marca se deduce automáticamente desde el modelo seleccionado).',
  })
  @IsUUID()
  modelId!: string;

  @ApiProperty({ example: '2458-XYZ' })
  @IsString()
  @IsNotEmpty()
  plate!: string;

  @ApiProperty({ example: 2021, minimum: 1950, maximum: 2100 })
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  year!: number;

  @ApiProperty({ example: 'Blanco Perla' })
  @IsString()
  @IsNotEmpty()
  color!: string;
}

export class UpdateVehicleDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'ID del modelo de vehículo (actualiza automáticamente la marca asociada).',
  })
  @IsOptional()
  @IsUUID()
  modelId?: string;

  @ApiPropertyOptional({ example: '2458-XYZ' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  plate?: string;

  @ApiPropertyOptional({ example: 2022, minimum: 1950, maximum: 2100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  year?: number;

  @ApiPropertyOptional({ example: 'Plata Metálico' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  color?: string;

  @ApiPropertyOptional({ enum: VehicleStatus })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiPropertyOptional({
    example: 'Corrección de color tras pintado',
    description:
      'Motivo opcional para los registros automáticos en el kardex de vehículos. Si se omite, se genera un motivo descriptivo por cada campo editado.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class VerifyVehiclePlateDto {
  @ApiProperty({
    enum: VerificationStatus,
    example: VerificationStatus.APPROVED,
    description: 'Nuevo estado de verificación de la placa (PENDING, APPROVED o REJECTED).',
  })
  @IsEnum(VerificationStatus)
  status!: VerificationStatus;

  @ApiPropertyOptional({
    example: 'Placa verificada correctamente contra la fotografía cargada',
    description: 'Observaciones opcionales de la revisión de placa.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ListVehiclesQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Solo aplica para ADMIN; BRANCH_ADMIN siempre filtra por su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Si es true, retorna solo vehículos ACTIVE y no asignados (isAssigned = false) listos para emparejar.',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  onlyAvailable?: boolean;

  @ApiPropertyOptional({ enum: VehicleStatus })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  modelId?: string;

  @ApiPropertyOptional({
    description: 'Búsqueda por placa del vehículo (índice pg_trgm sobre plate)',
    example: '2458',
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
