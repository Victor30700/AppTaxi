import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { VerificationStatus } from '../../domain/enums/user-role.enum';

export class PendingVerificationsQueryDto {
  @ApiPropertyOptional({
    description: 'Cantidad máxima de registros pendientes en el lote (1..50).',
    default: 15,
    minimum: 1,
    maximum: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero.' })
  @Min(1, { message: 'limit debe ser al menos 1.' })
  @Max(50, { message: 'limit no puede superar 50.' })
  limit?: number;
}

export class RecordPlateVerificationResultDto {
  @ApiProperty({
    description:
      'Huella (snapshotHash) recibida en GET /plates/pending para control optimista de concurrencia.',
    example: '9f86d081884c7d659a2feaa0',
  })
  @IsString({ message: 'snapshotHash debe ser una cadena de texto.' })
  @MaxLength(64, { message: 'snapshotHash no puede superar 64 caracteres.' })
  snapshotHash!: string;

  @ApiProperty({
    enum: [VerificationStatus.APPROVED, VerificationStatus.REJECTED],
    description: 'Resultado de la verificación automática de la placa.',
  })
  @IsIn([VerificationStatus.APPROVED, VerificationStatus.REJECTED], {
    message: 'status debe ser APPROVED o REJECTED.',
  })
  status!: VerificationStatus.APPROVED | VerificationStatus.REJECTED;

  @ApiProperty({
    description:
      'Detalle en español del resultado (o de todas las discrepancias encontradas).',
    example: 'Placa verificada automáticamente (6658CAR, confianza 100%).',
  })
  @IsString({ message: 'notes debe ser una cadena de texto.' })
  @MaxLength(1000, { message: 'notes no puede superar 1000 caracteres.' })
  notes!: string;

  @ApiPropertyOptional({
    description: 'Placa normalizada detectada por el worker OCR.',
    example: '6658CAR',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  detectedPlate?: string | null;

  @ApiPropertyOptional({
    description: 'Confianza promedio del OCR (0..1).',
    example: 0.99,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence?: number | null;
}

export class RecordDriverCiVerificationResultDto {
  @ApiProperty({
    description:
      'Huella (snapshotHash) recibida en GET /drivers/pending para control optimista de concurrencia.',
    example: '9f86d081884c7d659a2feaa0',
  })
  @IsString({ message: 'snapshotHash debe ser una cadena de texto.' })
  @MaxLength(64, { message: 'snapshotHash no puede superar 64 caracteres.' })
  snapshotHash!: string;

  @ApiProperty({
    enum: [VerificationStatus.APPROVED, VerificationStatus.REJECTED],
    description: 'Resultado de la verificación automática del CI.',
  })
  @IsIn([VerificationStatus.APPROVED, VerificationStatus.REJECTED], {
    message: 'status debe ser APPROVED o REJECTED.',
  })
  status!: VerificationStatus.APPROVED | VerificationStatus.REJECTED;

  @ApiProperty({
    description:
      'Detalle en español del resultado (o lista completa de discrepancias encontradas).',
    example:
      'CI verificado automáticamente (formato BIOMETRIC, vigente hasta 01/11/2028, confianza 99%).',
  })
  @IsString({ message: 'notes debe ser una cadena de texto.' })
  @MaxLength(1500, { message: 'notes no puede superar 1500 caracteres.' })
  notes!: string;

  @ApiPropertyOptional({
    description: 'Número de CI detectado por el worker OCR.',
    example: '1234567',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  detectedCiNumber?: string | null;

  @ApiPropertyOptional({
    description: 'Complemento del CI detectado por el worker OCR.',
    example: '1A',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  detectedCiComplement?: string | null;

  @ApiPropertyOptional({
    description: 'Nombre completo detectado en el CI.',
    example: 'MARIA RENEE RODRIGUEZ GONZALEZ',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  detectedFullName?: string | null;

  @ApiPropertyOptional({
    description: 'Fecha de vencimiento del CI detectada (YYYY-MM-DD).',
    example: '2028-11-01',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'ciExpiresAt debe tener formato de fecha YYYY-MM-DD.' },
  )
  ciExpiresAt?: string | null;

  @ApiPropertyOptional({
    description: 'Confianza promedio del OCR (0..1).',
    example: 0.985,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence?: number | null;

  @ApiPropertyOptional({
    description: 'Formato de CI detectado (BIOMETRIC, LEGACY, UNKNOWN).',
    example: 'BIOMETRIC',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  ciFormat?: string | null;
}
