import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class GeoPointDto {
  @ApiProperty({ example: -21.5312, minimum: -90, maximum: 90 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -64.731, minimum: -180, maximum: 180 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

export class ListZonesQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtro opcional de sucursal para ADMIN. Para BRANCH_ADMIN se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    example: 'Chapacos',
    description: 'Búsqueda parcial por nombre de zona.',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Filtra por zonas activas (true) o inactivas (false).',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;
}

export class CreateZoneDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal a la que pertenece la zona (obligatorio para ADMIN; opcional para BRANCH_ADMIN).',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({
    example: 'LOS CHAPACOS',
    maxLength: 120,
    description: 'Nombre del barrio o zona (único dentro de la sucursal).',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: '#3B82F6',
    default: '#3B82F6',
    description: 'Color hexadecimal (#RRGGBB) para pintar la zona en el mapa.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: 'El color debe ser un código hexadecimal válido (ej. #3B82F6).',
  })
  color?: string;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Indica si la zona está activa para despacho y lookup GPS.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    type: [GeoPointDto],
    minItems: 3,
    description:
      'Vértices ordenados del polígono (mínimo 3 puntos { lat, lng }). El backend cierra el anillo automáticamente y recorta al ras si ZONES_AUTO_CLIP=true.',
    example: [
      { lat: -21.5312, lng: -64.731 },
      { lat: -21.5325, lng: -64.725 },
      { lat: -21.537, lng: -64.728 },
      { lat: -21.5355, lng: -64.7335 },
    ],
  })
  @IsArray()
  @ArrayMinSize(3, {
    message: 'El polígono debe tener al menos 3 puntos.',
  })
  @ValidateNested({ each: true })
  @Type(() => GeoPointDto)
  coordinates!: GeoPointDto[];
}

export class UpdateZoneDto {
  @ApiPropertyOptional({
    example: 'LOS CHAPACOS NORTE',
    maxLength: 120,
    description: 'Nuevo nombre de la zona.',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    example: '#10B981',
    description: 'Nuevo color hexadecimal (#RRGGBB).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: 'El color debe ser un código hexadecimal válido (ej. #10B981).',
  })
  color?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Activa o desactiva la zona.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    type: [GeoPointDto],
    minItems: 3,
    description:
      'Nuevos vértices del polígono (mínimo 3 puntos). Se revalida y se recorta al ras si ZONES_AUTO_CLIP=true.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(3, {
    message: 'El polígono debe tener al menos 3 puntos.',
  })
  @ValidateNested({ each: true })
  @Type(() => GeoPointDto)
  coordinates?: GeoPointDto[];
}

export class LookupZoneQueryDto {
  @ApiProperty({ example: -21.534, minimum: -90, maximum: 90 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -64.729, minimum: -180, maximum: 180 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal opcional para ADMIN o PASSENGER. Para BRANCH_ADMIN y DRIVER se aplica automáticamente su sucursal.',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
