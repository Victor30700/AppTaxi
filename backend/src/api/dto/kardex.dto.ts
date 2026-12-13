import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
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
import {
  DriverKardexType,
  VehicleKardexType,
} from '../../domain/enums/kardex.enum';

export class ListVehicleKardexQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtro opcional de sucursal para ADMIN. Para BRANCH_ADMIN se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    example: '2458-XYZ',
    description:
      'Búsqueda parcial (sin distinguir mayúsculas) por placa en vehículo principal, entrante o saliente.',
  })
  @IsOptional()
  @IsString()
  plate?: string;

  @ApiPropertyOptional({
    example: 'Toyota Corolla',
    description:
      'Búsqueda parcial (sin distinguir mayúsculas) por marca o modelo en vehículo principal, entrante o saliente.',
  })
  @IsOptional()
  @IsString()
  brandModel?: string;

  @ApiPropertyOptional({
    example: 'móvil #15',
    description:
      'Búsqueda parcial (sin distinguir mayúsculas) por motivo del movimiento.',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    enum: VehicleKardexType,
    description: 'Filtro opcional por tipo de movimiento del kardex.',
  })
  @IsOptional()
  @IsEnum(VehicleKardexType)
  movementType?: VehicleKardexType;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Fecha inicial opcional (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página.',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description:
      'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25).',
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

export class VehicleKardexByPlateQueryDto {
  @ApiProperty({
    example: '2458-XYZ',
    description:
      'Placa obligatoria del vehículo a consultar (normalizada sin distinguir guiones ni mayúsculas).',
  })
  @IsString()
  @IsNotEmpty()
  plate!: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Fecha inicial opcional (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página.',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description:
      'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25).',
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

export class ListDriverKardexQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtro opcional de sucursal para ADMIN. Para BRANCH_ADMIN se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtra movimientos donde el conductor participe como usuario entrante o saliente.',
  })
  @IsOptional()
  @IsUUID()
  driverId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtra el historial de conductores de un móvil específico por su UUID.',
  })
  @IsOptional()
  @IsUUID()
  mobileUnitId?: string;

  @ApiPropertyOptional({
    example: '207',
    description:
      'Filtra el historial por número de móvil exacto (coincide con número actual o anterior).',
  })
  @IsOptional()
  @IsString()
  mobileNumber?: string;

  @ApiPropertyOptional({
    enum: DriverKardexType,
    description:
      'Tipo de movimiento: ENTRY, EXIT, SWAP, MOBILE_NUMBER_CHANGE, DRIVER_EDIT, DOCUMENT_UPDATE o VERIFICATION_CHANGE.',
  })
  @IsOptional()
  @IsEnum(DriverKardexType)
  movementType?: DriverKardexType;

  @ApiPropertyOptional({
    example: 'Miranda',
    description:
      'Búsqueda general por nombre completo del conductor (entrante/saliente), CI o número de móvil.',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Fecha inicial opcional (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página.',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description:
      'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25).',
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

export class DriverKardexByDriverQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'UUID del conductor (users.id). Debes enviar driverId o ciNumber.',
  })
  @IsOptional()
  @IsUUID()
  driverId?: string;

  @ApiPropertyOptional({
    example: '8345120',
    description:
      'Número de CI del conductor. Debes enviar driverId o ciNumber.',
  })
  @IsOptional()
  @IsString()
  ciNumber?: string;

  @ApiPropertyOptional({
    example: '1A',
    description: 'Complemento opcional del CI cuando se busca por ciNumber.',
  })
  @IsOptional()
  @IsString()
  ciComplement?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Fecha inicial opcional (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({
    description:
      'Token cursor Base64URL devuelto en pagination.nextCursor para obtener la siguiente página.',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    description:
      'Cantidad de registros por página (recomendado: 25, 50 o 100; default 25).',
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


export class ExportVehicleKardexPdfQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal a exportar. Obligatorio para ADMIN en modo global (para no mezclar registros de distintas sucursales). Para BRANCH_ADMIN se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    example: '2458-XYZ',
    description:
      'Si se envía, genera la ficha individual y el kardex completo (o por rango libre) de ese vehículo exacto (normalizado sin guiones ni mayúsculas). Si se omite, genera el reporte global (por defecto últimos 3 meses).',
  })
  @IsOptional()
  @IsString()
  plate?: string;

  @ApiPropertyOptional({
    example: 'Toyota Corolla',
    description:
      'Búsqueda parcial por marca o modelo (aplica en modo global).',
  })
  @IsOptional()
  @IsString()
  brandModel?: string;

  @ApiPropertyOptional({
    example: 'móvil #15',
    description: 'Búsqueda parcial por motivo del movimiento.',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    enum: VehicleKardexType,
    description: 'Filtro opcional por tipo de movimiento del kardex.',
  })
  @IsOptional()
  @IsEnum(VehicleKardexType)
  movementType?: VehicleKardexType;

  @ApiPropertyOptional({
    example: '2026-10-01',
    description:
      'Fecha inicial opcional (YYYY-MM-DD o ISO-8601). En modo global el rango máximo es de 3 meses (por defecto últimos 3 meses si no se envían fechas). En modo individual por placa el rango es libre.',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}

export class ExportDriverKardexPdfQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal a exportar. Obligatorio para ADMIN en modo global (para no mezclar registros de distintas sucursales). Para BRANCH_ADMIN se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Si se envía driverId o ciNumber, genera la ficha individual y el kardex del conductor (rango de fechas libre).',
  })
  @IsOptional()
  @IsUUID()
  driverId?: string;

  @ApiPropertyOptional({
    example: '8345120',
    description:
      'Número de CI del conductor para generar la ficha individual + kardex (rango de fechas libre).',
  })
  @IsOptional()
  @IsString()
  ciNumber?: string;

  @ApiPropertyOptional({
    example: '1A',
    description:
      'Complemento opcional del CI cuando se genera ficha individual por ciNumber.',
  })
  @IsOptional()
  @IsString()
  ciComplement?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtro opcional por UUID de móvil (historial por móvil).',
  })
  @IsOptional()
  @IsUUID()
  mobileUnitId?: string;

  @ApiPropertyOptional({
    example: '207',
    description: 'Filtro opcional por número de móvil exacto.',
  })
  @IsOptional()
  @IsString()
  mobileNumber?: string;

  @ApiPropertyOptional({
    enum: DriverKardexType,
    description: 'Filtro opcional por tipo de movimiento del kardex.',
  })
  @IsOptional()
  @IsEnum(DriverKardexType)
  movementType?: DriverKardexType;

  @ApiPropertyOptional({
    example: 'Miranda',
    description:
      'Búsqueda general por nombre completo, CI o número de móvil (aplica en modo global).',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: '2026-10-01',
    description:
      'Fecha inicial opcional (YYYY-MM-DD o ISO-8601). En modo global el rango máximo es de 3 meses (por defecto últimos 3 meses si no se envían fechas). En modo individual por conductor el rango es libre.',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha final opcional inclusive (YYYY-MM-DD o ISO-8601).',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}
